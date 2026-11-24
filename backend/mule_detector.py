"""
🛡️ R4C TraceGrid — Rule-Based Mule Account Detector
Explainable heuristic scoring engine for financial crime and mule account triage.
Calculates transparent risk scores (0-100) and evidence-linked trigger reasons.
"""

from datetime import datetime
from collections import defaultdict
from typing import List, Dict, Any, Optional

def parse_iso(dt_val: Any) -> Optional[datetime]:
    """Tolerant ISO/timestamp parser supporting Indian bank statement date formats and datetime objects."""
    if not dt_val:
        return None
    if isinstance(dt_val, datetime):
        return dt_val
    dt_str = str(dt_val).strip()
    cleaned = dt_str.replace("Z", "+00:00").replace(" ", "T")
    try:
        return datetime.fromisoformat(cleaned)
    except Exception:
        pass

    formats = (
        "%d-%b-%Y %H:%M:%S",
        "%d-%b-%Y %H:%M",
        "%d-%b-%Y",
        "%d/%m/%Y %H:%M:%S",
        "%d/%m/%Y %H:%M",
        "%d/%m/%Y",
        "%d-%m-%Y %H:%M:%S",
        "%d-%m-%Y %H:%M",
        "%d-%m-%Y",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d"
    )
    for fmt in formats:
        try:
            return datetime.strptime(dt_str[:25].strip(), fmt)
        except Exception:
            try:
                return datetime.strptime(dt_str[:19].strip(), fmt)
            except Exception:
                continue
    return None

class MuleDetector:
    def __init__(self, transactions: List[Dict[str, Any]]):
        self.transactions = transactions
        self.accounts = self._extract_account_map()

    def _extract_account_map(self) -> Dict[str, Dict[str, Any]]:
        accs = defaultdict(lambda: {
            "incoming": [],
            "outgoing": [],
            "all": []
        })
        for tx in self.transactions:
            src = tx.get("from") or tx.get("from_account") or ""
            dst = tx.get("to") or tx.get("to_account") or ""
            amt = float(tx.get("amount") or 0)
            dt = parse_iso(tx.get("datetime") or tx.get("date") or "")
            
            # Fallback for single-account ledger format (account + type/direction + counterparty)
            if not src and not dst:
                acc = tx.get("account") or tx.get("account_reference") or ""
                cp = tx.get("counterparty") or "EXTERNAL_COUNTERPARTY"
                ttype = str(tx.get("type") or tx.get("direction") or "").upper()
                if "CREDIT" in ttype or "CR" in ttype or "IN" in ttype:
                    dst = acc
                    src = cp
                else:
                    src = acc
                    dst = cp

            tx_clean = {**tx, "from": src, "to": dst, "amount": amt, "parsed_dt": dt}

            if src:
                accs[src]["outgoing"].append(tx_clean)
                accs[src]["all"].append(tx_clean)
            if dst:
                accs[dst]["incoming"].append(tx_clean)
                accs[dst]["all"].append(tx_clean)

        for a in accs.values():
            a["incoming"].sort(key=lambda x: x["parsed_dt"] or datetime.min)
            a["outgoing"].sort(key=lambda x: x["parsed_dt"] or datetime.min)
            a["all"].sort(key=lambda x: x["parsed_dt"] or datetime.min)
        return accs

    def analyze_account(self, acc_id: str) -> Dict[str, Any]:
        """Evaluates all 5 explainable rules on a single account."""
        data = self.accounts.get(acc_id)
        if not data:
            return {"id": acc_id, "score": 0, "level": "Low", "rules": [], "reasons": []}

        incoming = data["incoming"]
        outgoing = data["outgoing"]
        all_tx = data["all"]

        rules_triggered = []
        score = 0

        # -------------------------------------------------------------
        # RULE 1: Rapid In-Out (Pass-Through Velocity)
        # Window: 1 to 24 hours. High % of incoming funds leaves quickly.
        # -------------------------------------------------------------
        rapid_hit = False
        rapid_details = []
        for inc in incoming:
            if not inc["parsed_dt"]:
                continue
            window_outgoing = [
                out for out in outgoing
                if out["parsed_dt"] and 0 <= (out["parsed_dt"] - inc["parsed_dt"]).total_seconds() <= 24 * 3600
            ]
            if not window_outgoing:
                continue

            out_sum = sum(o["amount"] for o in window_outgoing)
            if inc["amount"] > 0 and (out_sum / inc["amount"]) >= 0.70:
                retention_pct = max(0.0, (inc["amount"] - out_sum) / inc["amount"] * 100)
                fastest_sec = min((o["parsed_dt"] - inc["parsed_dt"]).total_seconds() for o in window_outgoing)
                hours = max(0.1, round(fastest_sec / 3600, 1))
                rapid_hit = True
                ev_ids = [inc.get("id")] + [o.get("id") for o in window_outgoing[:3]]
                rapid_details.append(
                    f"Rapid In-Out Pass-Through: ₹{inc['amount']:,.0f} credited was {round(out_sum/inc['amount']*100)}% debited (₹{out_sum:,.0f}) within {hours}h (residual balance retained: {retention_pct:.1f}%). [Tx: {', '.join(filter(None, ev_ids))}]"
                )
                break

        if rapid_hit:
            score += 30
            rules_triggered.append({
                "rule": "RAPID_IN_OUT",
                "name": "Rapid In-Out (Pass-Through Velocity)",
                "weight": 30,
                "reason": rapid_details[0]
            })

        # -------------------------------------------------------------
        # RULE 2: Many Small Credits from Unrelated Senders
        # Distinct senders sending credits below threshold (<= ₹10,000)
        # -------------------------------------------------------------
        small_credits = [t for t in incoming if 0 < t["amount"] <= 10000]
        unique_small_senders = set(t.get("from") for t in small_credits if t.get("from"))
        if len(unique_small_senders) >= 3 or len(small_credits) >= 4:
            rule_weight = 30 if len(unique_small_senders) >= 5 else 25
            score += rule_weight
            tot_small = sum(t["amount"] for t in small_credits)
            sample_senders = list(unique_small_senders)[:3]
            ev_ids = [t.get("id") for t in small_credits[:3]]
            rules_triggered.append({
                "rule": "MANY_SMALL_CREDITS",
                "name": "Small Credits Collection Fan-In",
                "weight": rule_weight,
                "reason": f"Fan-In Aggregator: Received {len(small_credits)} small deposits (< ₹10,000) totaling ₹{tot_small:,.0f} from {len(unique_small_senders)} unique senders ({', '.join(sample_senders)}...). [Tx: {', '.join(filter(None, ev_ids))}]"
            })

        # -------------------------------------------------------------
        # RULE 3: Round-Figure Layering
        # Multiples like 10,000, 25,000, 50,000, 1,00,000 or chained cuts
        # -------------------------------------------------------------
        round_figures = [
            t for t in all_tx
            if t["amount"] >= 10000 and (t["amount"] % 10000 == 0 or t["amount"] % 25000 == 0)
        ]
        
        # Check chained transfers minus cut (90% - 98% pass-through)
        chained_commission = False
        chained_reason = ""
        for inc in incoming:
            for out in outgoing:
                if inc["parsed_dt"] and out["parsed_dt"] and 0 < (out["parsed_dt"] - inc["parsed_dt"]).total_seconds() <= 48 * 3600:
                    ratio = out["amount"] / inc["amount"] if inc["amount"] else 0
                    if 0.90 <= ratio <= 0.98 and inc["amount"] >= 20000:
                        commission_cut = inc["amount"] - out["amount"]
                        chained_commission = True
                        chained_reason = f"Chained pass-through of ₹{out['amount']:,.0f} from ₹{inc['amount']:,.0f} (minus {commission_cut:,.0f} cut / {round((1-ratio)*100,1)}% commission)"
                        break
            if chained_commission:
                break

        if len(round_figures) >= 2 or chained_commission:
            score += 20
            tot_round = sum(t["amount"] for t in round_figures)
            reasons = []
            if len(round_figures) >= 2:
                reasons.append(f"{len(round_figures)} exact round-figure transfers totaling ₹{tot_round:,.0f} (multiples of ₹10k/₹25k/₹50k/₹1L)")
            if chained_commission:
                reasons.append(chained_reason)
            rules_triggered.append({
                "rule": "ROUND_FIGURE_LAYERING",
                "name": "Round-Figure Layering & Chaining",
                "weight": 20,
                "reason": "Round-Figure Layering: " + "; ".join(reasons) + "."
            })

        # -------------------------------------------------------------
        # RULE 4: Dormant Account Waking Up
        # Long period of no activity followed by sudden burst of transfers
        # (excludes automated bank interest/charges from customer activity gap)
        # -------------------------------------------------------------
        dormant_burst = False
        burst_info = ""
        import re
        customer_txs = [
            t for t in all_tx
            if t["parsed_dt"] and t.get("counterparty") not in ("BANK INTEREST", "BANK CHARGES")
            and not re.search(r"\b(INT\.PD|INTEREST|SMS\s*CHRG)\b", t.get("narration", ""), re.I)
        ]
        valid_dates = customer_txs if len(customer_txs) >= 2 else [t for t in all_tx if t["parsed_dt"]]
        for i in range(len(valid_dates) - 1):
            t1 = valid_dates[i]["parsed_dt"]
            t2 = valid_dates[i + 1]["parsed_dt"]
            gap_days = (t2 - t1).total_seconds() / 86400.0
            if gap_days >= 14:  # At least 2 weeks of zero customer activity
                # Check burst in the next 48 hours
                burst_txs = [t for t in valid_dates[i + 1:] if (t["parsed_dt"] - t2).total_seconds() <= 48 * 3600]
                burst_sum = sum(t["amount"] for t in burst_txs)
                if len(burst_txs) >= 2 or burst_sum >= 40000:
                    dormant_burst = True
                    burst_info = f"Sudden burst of {len(burst_txs)} transactions (₹{burst_sum:,.0f}) within 48h following a {int(gap_days)}-day period of dormancy"
                    break

        if dormant_burst:
            score += 20
            rules_triggered.append({
                "rule": "DORMANT_WAKING_UP",
                "name": "Dormant Account Sudden Reactivation",
                "weight": 20,
                "reason": f"Dormant Account Reactivated: {burst_info}."
            })

        # -------------------------------------------------------------
        # RULE 5: Repeated Counterparties
        # Track velocity and frequency between the same pair / UPI
        # -------------------------------------------------------------
        counterparty_counts = defaultdict(int)
        for t in all_tx:
            other = t.get("to") if t.get("from") == acc_id else t.get("from")
            if other and other != acc_id and other != "UNKNOWN":
                counterparty_counts[other] += 1

        repeated = [(cp, cnt) for cp, cnt in counterparty_counts.items() if cnt >= 2]
        if repeated:
            top_cp, top_cnt = max(repeated, key=lambda x: x[1])
            rule_weight = 15
            score += rule_weight
            rules_triggered.append({
                "rule": "REPEATED_COUNTERPARTIES",
                "name": "High-Frequency Repeated Counterparties",
                "weight": rule_weight,
                "reason": f"Repeated Counterparties: {top_cnt} rapid transfers observed with {top_cp} ({len(repeated)} distinct repeat entities detected)."
            })

        # Cap score at 100
        final_score = min(100, score)
        level = "Critical" if final_score >= 80 else "High" if final_score >= 55 else "Medium" if final_score >= 30 else "Low"

        return {
            "id": acc_id,
            "score": final_score,
            "level": level,
            "rule_count": len(rules_triggered),
            "rules": rules_triggered,
            "reasons": [r["reason"] for r in rules_triggered],
            "total_credits": sum(t["amount"] for t in incoming),
            "total_debits": sum(t["amount"] for t in outgoing),
            "tx_count": len(all_tx)
        }

    def detect_all(self) -> List[Dict[str, Any]]:
        """Scans and ranks every account across the transactions."""
        results = []
        for acc_id in self.accounts.keys():
            res = self.analyze_account(acc_id)
            if res["score"] >= 20:  # Include accounts with notable suspicion
                results.append(res)
        results.sort(key=lambda x: x["score"], reverse=True)
        return results
