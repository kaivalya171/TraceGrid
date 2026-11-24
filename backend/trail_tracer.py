"""
🛡️ R4C TraceGrid — Deterministic Money Trail Tracer
Traces financial flows from victim UTR hop-by-hop through intermediary accounts.
Implements FIFO and proportional fund allocation, time-held accounting,
circular-flow prevention, and terminal destination classification.
"""

from datetime import datetime
from collections import defaultdict
import re
from typing import List, Dict, Any, Optional, Set, Tuple
from backend.mule_detector import MuleDetector, parse_iso

def norm_account(acc: str) -> str:
    """Normalizes account references, extracting the primary identifier/name."""
    if not acc:
        return ""
    m = re.match(r"^(.+?)\s*\(([\w\d]+)\)$", acc.strip())
    if m:
        return m.group(1).strip()
    return acc.strip()

def is_cashout_entity(acc_str: str, narr_str: str = "") -> bool:
    """Detects ATM, cash withdrawals, and self cash-outs."""
    combined = f"{acc_str} {narr_str}".upper()
    return bool(re.search(r"\b(ATM|CASH\s*WDL|CASH\s*OUT|SELF\s*WDL|BRANCH\s*ATM)\b", combined))

def extract_account_details(acc_str: str, narr_str: str = "") -> Dict[str, str]:
    """Extracts holder name, account number, masked version, and bank name."""
    acc_clean = (acc_str or "").strip()
    holder = acc_clean
    acc_no = ""
    bank = "Commercial Bank"
    
    m = re.match(r"^(.+?)\s*\(([\w\d]+)\)$", acc_clean)
    if m:
        holder = m.group(1).strip()
        acc_no = m.group(2).strip()

    if is_cashout_entity(acc_clean, narr_str):
        holder = "ATM Cash Withdrawal" if "ATM" in acc_clean.upper() else "Cash Withdrawal"
        bank = "ATM Terminal"
        masked = "CASH-OUT"
    elif "SBI" in acc_clean or "STATE BANK" in acc_clean.upper():
        bank = "State Bank of India"
        masked = f"•••{acc_no[-4:]}" if len(acc_no) >= 4 else (acc_no or "••••")
    elif "HDFC" in acc_clean:
        bank = "HDFC Bank"
        masked = f"•••{acc_no[-4:]}" if len(acc_no) >= 4 else (acc_no or "••••")
    elif "CO-OPERATIVE" in acc_clean.upper() or "DEMO CO" in acc_clean.upper():
        bank = "Demo Co-Op Bank"
        masked = f"•••{acc_no[-4:]}" if len(acc_no) >= 4 else (acc_no or "••••")
    elif "SAMPLE NATIONAL" in acc_clean.upper():
        bank = "Sample National Bank"
        masked = f"•••{acc_no[-4:]}" if len(acc_no) >= 4 else (acc_no or "••••")
    else:
        masked = f"•••{acc_no[-4:]}" if len(acc_no) >= 4 else (acc_no or "••••")

    return {"holder": holder, "account_no": acc_no, "masked": masked, "bank": bank}

def clean_tx(t: Dict[str, Any]) -> Dict[str, Any]:
    """Returns a copy of a transaction dict suitable for clean JSON serialization."""
    return {k: v for k, v in t.items() if k != "parsed_dt"}

def format_delay(seconds: float) -> str:
    """Formats time delay nicely: '+9 min', '+1.2 hrs', '+2 days'."""
    if seconds <= 0:
        return "0 min"
    if seconds < 60:
        return f"{int(seconds)}s"
    minutes = round(seconds / 60)
    if minutes < 60:
        return f"+{minutes} min"
    hours = round(seconds / 3600, 1)
    if hours < 24:
        return f"+{hours} hrs"
    days = round(seconds / 86400, 1)
    return f"+{days} days"

def format_time_held(seconds: float) -> str:
    """Formats holding time."""
    if seconds <= 0:
        return "held < 1m"
    minutes = round(seconds / 60)
    if minutes < 60:
        return f"held {minutes} min"
    hours = round(seconds / 3600, 1)
    if hours < 24:
        return f"held {hours} hrs"
    days = round(seconds / 86400, 1)
    return f"held {days} days"

class MoneyTrailTracer:
    def __init__(self, transactions: List[Dict[str, Any]], statement_accounts: Optional[Set[str]] = None):
        self.raw_transactions = transactions
        self.statement_accounts = set(norm_account(a).upper() for a in (statement_accounts or []))
        self.transactions = self._normalize_and_deduplicate()
        
        # Run MuleDetector on normalized transactions so accounts match directly
        normed_for_detector = [
            {**t, "from": t["from_norm"], "to": t["to_norm"]}
            for t in self.transactions
        ]
        self.mule_detector = MuleDetector(normed_for_detector)
        self.mule_profiles = {m["id"]: m for m in self.mule_detector.detect_all()}

    def _normalize_and_deduplicate(self) -> List[Dict[str, Any]]:
        seen_utr_tx = set()
        normed = []

        for i, tx in enumerate(self.raw_transactions):
            src = tx.get("from") or tx.get("from_account") or ""
            dst = tx.get("to") or tx.get("to_account") or ""
            amt = float(tx.get("amount") or 0)
            dt_raw = tx.get("datetime") or tx.get("date") or ""
            dt = parse_iso(dt_raw)
            utr = str(tx.get("utr") or "").strip()
            narr = str(tx.get("narration") or "").strip()

            src_norm = norm_account(src).upper()
            dst_norm = norm_account(dst).upper()

            # Deduplicate same inter-statement transfer if present in both statements
            dedup_key = (utr, round(amt, 2), src_norm, dst_norm) if utr else None
            if dedup_key and dedup_key in seen_utr_tx:
                continue
            if dedup_key:
                seen_utr_tx.add(dedup_key)

            mode = "IMPS"
            if "UPI" in narr.upper() or "UPI" in utr.upper(): mode = "UPI"
            elif "NEFT" in narr.upper(): mode = "NEFT"
            elif "RTGS" in narr.upper(): mode = "RTGS"
            elif is_cashout_entity(dst, narr): mode = "ATM-Cash"

            normed.append({
                "id": tx.get("id") or f"TX-{i+1:04d}",
                "from": src,
                "from_norm": src_norm,
                "to": dst,
                "to_norm": dst_norm,
                "amount": amt,
                "datetime": str(dt_raw),
                "parsed_dt": dt,
                "utr": utr,
                "narration": narr,
                "mode": mode,
                "source_file": tx.get("source_file", ""),
                "source_row": tx.get("source_row", ""),
                "balance": tx.get("balance")
            })

            if tx.get("account_reference"):
                self.statement_accounts.add(norm_account(tx["account_reference"]).upper())

        return normed

    def find_victim_tx(self, utr: Optional[str] = None, account: Optional[str] = None, tx_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """Finds the starting victim transaction by UTR, account, or tx ID."""
        if utr:
            clean_utr = utr.strip()
            for tx in self.transactions:
                if clean_utr.lower() == tx["utr"].lower() or clean_utr in tx["utr"]:
                    return tx
        if tx_id:
            for tx in self.transactions:
                if tx["id"] == tx_id:
                    return tx
        if account:
            norm_acc = norm_account(account).upper()
            outgoing = [t for t in self.transactions if t["from_norm"] == norm_acc]
            if outgoing:
                outgoing.sort(key=lambda x: x["amount"], reverse=True)
                return outgoing[0]
        return None

    def trace(
        self,
        victim_utr: Optional[str] = None,
        start_account: Optional[str] = None,
        start_tx_id: Optional[str] = None,
        max_hops: int = 6,
        time_window_hours: float = 72.0,
        min_amount: float = 500.0,
        include_small: bool = True,
        allocation_method: str = "fifo",
        merge_parallel: bool = False
    ) -> Dict[str, Any]:
        """
        Executes deterministic multi-hop fund tracing from the victim entry point.
        """
        v_tx = self.find_victim_tx(utr=victim_utr, account=start_account, tx_id=start_tx_id)
        if not v_tx:
            return {
                "success": False,
                "message": f"Transaction not found for UTR: {victim_utr or 'N/A'}",
                "nodes": [],
                "edges": [],
                "summary": None
            }

        victim_amount = v_tx["amount"]
        v_dt = v_tx["parsed_dt"] or datetime.min

        # 1. Victim Node (Hop 0)
        v_details = extract_account_details(v_tx["from"])
        nodes: Dict[str, Dict[str, Any]] = {}
        nodes[v_tx["from_norm"]] = {
            "id": v_tx["from_norm"],
            "raw_name": v_tx["from"],
            "holder": v_details["holder"],
            "account_no": v_details["account_no"],
            "masked": v_details["masked"],
            "bank": v_details["bank"],
            "hop": 0,
            "category": "victim",
            "risk_score": 0,
            "risk_level": "Low",
            "received_amount": 0.0,
            "sent_amount": victim_amount,
            "traced_in": 0.0,
            "traced_out": victim_amount,
            "balance_retained": 0.0,
            "time_held_str": "Source",
            "time_held_seconds": 0,
            "first_received_time": v_tx["datetime"],
            "last_sent_time": v_tx["datetime"],
            "has_statement": True,
            "transactions_in": [],
            "transactions_out": [clean_tx(v_tx)],
            "rule_hits": []
        }

        hop1_acc = v_tx["to_norm"]
        edges: List[Dict[str, Any]] = []

        # Root Edge: Victim -> Hop 1
        edges.append({
            "id": f"E-ROOT-{v_tx['id']}",
            "source": v_tx["from_norm"],
            "target": hop1_acc,
            "amount": victim_amount,
            "traced_amount": victim_amount,
            "is_traced": True,
            "datetime": v_tx["datetime"],
            "utr": v_tx["utr"],
            "mode": v_tx["mode"],
            "narration": v_tx["narration"],
            "elapsed_seconds": 0,
            "elapsed_str": "0 min",
            "is_fast": False,
            "is_round": (victim_amount >= 10000 and victim_amount % 10000 == 0),
            "transactions": [clean_tx(v_tx)]
        })

        visited_hops: Dict[str, int] = {v_tx["from_norm"]: 0, hop1_acc: 1}
        # Account state: accumulated incoming funds, earliest arrival time
        account_funds: Dict[str, float] = defaultdict(float)
        account_funds[hop1_acc] = victim_amount
        account_earliest_arr: Dict[str, datetime] = {hop1_acc: v_dt}
        
        # Track allocated outgoing transaction IDs across all hops to prevent duplicate consumption
        allocated_tx_ids: Set[str] = set()

        # Frontier: list of accounts at the current hop level
        current_level_accounts: List[Tuple[str, int]] = [(hop1_acc, 1)]

        while current_level_accounts:
            next_level_accounts: List[Tuple[str, int]] = []

            for curr_acc, curr_hop in current_level_accounts:
                avail_funds = account_funds[curr_acc]
                curr_arr_dt = account_earliest_arr.get(curr_acc, v_dt)

                # Initialize node if not created yet
                if curr_acc not in nodes:
                    acc_sample = next((t["to"] for t in self.transactions if t["to_norm"] == curr_acc), curr_acc)
                    details = extract_account_details(acc_sample)
                    mule_prof = self.mule_profiles.get(curr_acc) or self.mule_profiles.get(details["holder"]) or {}
                    r_score = mule_prof.get("score", 0)
                    r_level = mule_prof.get("level", "Medium" if r_score >= 30 else "Low")

                    has_stmt = (curr_acc in self.statement_accounts or details["holder"].upper() in self.statement_accounts)
                    
                    if is_cashout_entity(curr_acc):
                        cat = "cashout"
                    elif not has_stmt:
                        cat = "external"
                    elif r_level == "Critical":
                        cat = "mule_critical"
                    elif r_level == "High":
                        cat = "mule_high"
                    elif r_level == "Medium":
                        cat = "mule_medium"
                    else:
                        cat = "mule_low"

                    nodes[curr_acc] = {
                        "id": curr_acc,
                        "raw_name": acc_sample,
                        "holder": details["holder"],
                        "account_no": details["account_no"],
                        "masked": details["masked"],
                        "bank": details["bank"],
                        "hop": curr_hop,
                        "category": cat,
                        "risk_score": r_score,
                        "risk_level": r_level,
                        "received_amount": 0.0,
                        "sent_amount": 0.0,
                        "traced_in": avail_funds,
                        "traced_out": 0.0,
                        "balance_retained": avail_funds,
                        "time_held_str": "held —",
                        "time_held_seconds": 0,
                        "first_received_time": curr_arr_dt.isoformat() if curr_arr_dt != datetime.min else "",
                        "last_sent_time": "",
                        "has_statement": has_stmt,
                        "transactions_in": [],
                        "transactions_out": [],
                        "rule_hits": mule_prof.get("rules", [])
                    }

                # Terminal checks
                if nodes[curr_acc]["category"] in ("cashout", "external"):
                    continue

                if curr_hop >= max_hops:
                    continue

                # Candidate outgoing transactions after arrival
                out_candidates = [
                    t for t in self.transactions
                    if t["from_norm"] == curr_acc
                    and t["id"] not in allocated_tx_ids
                    and t["parsed_dt"]
                    and t["parsed_dt"] >= curr_arr_dt
                ]

                # Filter within time window
                window_sec = time_window_hours * 3600
                out_candidates = [
                    t for t in out_candidates
                    if (t["parsed_dt"] - curr_arr_dt).total_seconds() <= window_sec
                ]

                # Filter small amounts unless toggle is on
                if not include_small:
                    out_candidates = [t for t in out_candidates if t["amount"] >= min_amount]

                out_candidates.sort(key=lambda x: x["parsed_dt"] or datetime.min)

                if not out_candidates:
                    if nodes[curr_acc]["category"] not in ("victim", "cashout", "external"):
                        nodes[curr_acc]["category"] = "holding"
                    continue

                pool = avail_funds
                first_dep_dt = None
                total_sent_in_trail = 0.0

                for out_tx in out_candidates:
                    if pool <= 0 and allocation_method == "fifo":
                        break

                    out_amt = out_tx["amount"]
                    traced_amt = min(pool, out_amt) if allocation_method == "fifo" else round(min(out_amt, out_amt * (avail_funds / max(1.0, sum(t["amount"] for t in out_candidates)))), 2)

                    if traced_amt <= 0:
                        continue

                    pool -= traced_amt
                    total_sent_in_trail += traced_amt
                    allocated_tx_ids.add(out_tx["id"])
                    dst_acc = out_tx["to_norm"]
                    out_dt = out_tx["parsed_dt"] or curr_arr_dt

                    if not first_dep_dt:
                        first_dep_dt = out_dt

                    delay_sec = max(0.0, (out_dt - curr_arr_dt).total_seconds())

                    is_circular = False
                    if dst_acc in visited_hops and visited_hops[dst_acc] <= curr_hop:
                        is_circular = True

                    edge_id = f"E-{curr_hop}-{out_tx['id']}"
                    edge_obj = {
                        "id": edge_id,
                        "source": curr_acc,
                        "target": dst_acc,
                        "amount": out_amt,
                        "traced_amount": traced_amt,
                        "is_traced": True,
                        "datetime": out_tx["datetime"],
                        "utr": out_tx["utr"],
                        "mode": out_tx["mode"],
                        "narration": out_tx["narration"],
                        "elapsed_seconds": delay_sec,
                        "elapsed_str": format_delay(delay_sec),
                        "is_fast": (delay_sec <= 900),  # Under 15 minutes!
                        "is_round": (out_amt >= 10000 and (out_amt % 10000 == 0 or out_amt % 25000 == 0)),
                        "is_circular": is_circular,
                        "transactions": [clean_tx(out_tx)]
                    }
                    edges.append(edge_obj)
                    nodes[curr_acc]["transactions_out"].append(clean_tx(out_tx))

                    if is_circular:
                        if dst_acc in nodes:
                            nodes[dst_acc]["is_circular"] = True
                            nodes[dst_acc]["category"] = "circular"
                        continue

                    # Accumulate incoming funds for downstream node
                    account_funds[dst_acc] += traced_amt
                    if dst_acc not in account_earliest_arr or out_dt < account_earliest_arr[dst_acc]:
                        account_earliest_arr[dst_acc] = out_dt

                    visited_hops[dst_acc] = curr_hop + 1
                    if (dst_acc, curr_hop + 1) not in next_level_accounts:
                        next_level_accounts.append((dst_acc, curr_hop + 1))

                # Update holding times and balances
                nodes[curr_acc]["sent_amount"] += total_sent_in_trail
                nodes[curr_acc]["traced_out"] += total_sent_in_trail
                nodes[curr_acc]["balance_retained"] = max(0.0, nodes[curr_acc]["traced_in"] - nodes[curr_acc]["traced_out"])
                
                if nodes[curr_acc]["balance_retained"] >= 1000 and nodes[curr_acc]["category"] not in ("cashout", "victim", "external"):
                    nodes[curr_acc]["category"] = "holding"

                if first_dep_dt:
                    held_seconds = max(0.0, (first_dep_dt - curr_arr_dt).total_seconds())
                    nodes[curr_acc]["time_held_seconds"] = held_seconds
                    nodes[curr_acc]["time_held_str"] = format_time_held(held_seconds)
                    nodes[curr_acc]["last_sent_time"] = first_dep_dt.isoformat()

            current_level_accounts = next_level_accounts

        # Build list of final destination nodes that haven't been added yet
        for edge in edges:
            src = edge["source"]
            dst = edge["target"]
            if dst not in nodes:
                dst_sample = next((t["to"] for t in self.transactions if t["to_norm"] == dst), dst)
                details = extract_account_details(dst_sample, edge.get("narration", ""))
                is_cash = is_cashout_entity(dst, edge.get("narration", ""))
                cat = "cashout" if is_cash else "external"

                src_hop = nodes.get(src, {}).get("hop", 1)
                nodes[dst] = {
                    "id": dst,
                    "raw_name": dst_sample,
                    "holder": details["holder"],
                    "account_no": details["account_no"],
                    "masked": details["masked"],
                    "bank": details["bank"],
                    "hop": src_hop + 1,
                    "category": cat,
                    "risk_score": 0,
                    "risk_level": "Low" if is_cash else "Medium",
                    "received_amount": edge["amount"],
                    "sent_amount": 0.0,
                    "traced_in": edge["traced_amount"],
                    "traced_out": 0.0,
                    "balance_retained": edge["traced_amount"],
                    "time_held_str": "Cash-Out Point" if is_cash else "External / Statement Missing",
                    "time_held_seconds": 0,
                    "first_received_time": edge["datetime"],
                    "last_sent_time": "",
                    "has_statement": False,
                    "transactions_in": edge["transactions"],
                    "transactions_out": [],
                    "rule_hits": []
                }
            else:
                nodes[dst]["received_amount"] += edge["amount"]
                nodes[dst]["transactions_in"].extend(edge["transactions"])

        # Merge parallel edges if requested
        rendered_edges = edges
        if merge_parallel:
            grouped_edges = defaultdict(list)
            for e in edges:
                grouped_edges[(e["source"], e["target"])].append(e)

            merged = []
            for (src, tgt), e_list in grouped_edges.items():
                if len(e_list) == 1:
                    merged.append(e_list[0])
                else:
                    tot_amt = sum(x["amount"] for x in e_list)
                    tot_traced = sum(x["traced_amount"] for x in e_list)
                    all_tx = [tx for x in e_list for tx in x["transactions"]]
                    merged.append({
                        "id": f"E-MERGED-{src}-{tgt}",
                        "source": src,
                        "target": tgt,
                        "amount": tot_amt,
                        "traced_amount": tot_traced,
                        "is_traced": True,
                        "datetime": e_list[0]["datetime"],
                        "utr": f"{len(e_list)} transfers",
                        "mode": e_list[0]["mode"],
                        "narration": f"{len(e_list)} transfers combined",
                        "elapsed_seconds": min(x["elapsed_seconds"] for x in e_list),
                        "elapsed_str": e_list[0]["elapsed_str"],
                        "is_fast": any(x["is_fast"] for x in e_list),
                        "is_round": any(x["is_round"] for x in e_list),
                        "is_merged": True,
                        "count": len(e_list),
                        "transactions": all_tx
                    })
            rendered_edges = merged

        # Summary Metrics
        total_traced = sum(e["traced_amount"] for e in edges if e["source"] == v_tx["from_norm"])
        cashed_out = sum(n["traced_in"] for n in nodes.values() if n["category"] == "cashout")
        still_held = sum(n["balance_retained"] for n in nodes.values() if n["category"] in ("holding", "mule_critical", "mule_high", "mule_medium"))
        
        all_delays = [e["elapsed_seconds"] for e in edges if e["elapsed_seconds"] > 0]
        fastest_sec = min(all_delays) if all_delays else 0
        fastest_str = format_delay(fastest_sec) if fastest_sec else "Instant"

        max_observed_hop = max((n["hop"] for n in nodes.values()), default=0)
        mule_count = sum(1 for n in nodes.values() if n["category"].startswith("mule_") or n["risk_score"] >= 30)

        cashout_edges = [e for e in edges if "ATM" in e["target"] or "CASH" in e["target"] or "WDL" in e["target"]]
        if cashout_edges:
            first_co_dt = parse_iso(cashout_edges[0]["datetime"]) or v_dt
            time_to_cashout_sec = max(0.0, (first_co_dt - v_dt).total_seconds())
            time_to_cashout_str = format_delay(time_to_cashout_sec)
        else:
            time_to_cashout_str = "No Cashout Observed"

        summary = {
            "amount_lost": victim_amount,
            "amount_traced": total_traced,
            "hops_count": max_observed_hop,
            "mules_count": mule_count,
            "amount_cashed_out": cashed_out,
            "amount_still_held": still_held,
            "time_to_cashout": time_to_cashout_str,
            "fastest_transfer_time": fastest_str,
            "victim_info": {
                "name": v_details["holder"],
                "account": v_details["account_no"],
                "masked": v_details["masked"],
                "amount": victim_amount,
                "datetime": v_tx["datetime"],
                "utr": v_tx["utr"],
                "mode": v_tx["mode"],
                "bank": v_details["bank"]
            }
        }

        node_list = list(nodes.values())
        node_list.sort(key=lambda x: (x["hop"], -x["traced_in"]))

        return {
            "success": True,
            "victim_utr": v_tx["utr"],
            "nodes": node_list,
            "edges": rendered_edges,
            "all_edges": edges,
            "summary": summary
        }
