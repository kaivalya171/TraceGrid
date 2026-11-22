# R4C - Rajasthan Crime Response & Legal Records Grid

> **CipherCrew — SKIT Jaipur**  
> Integrated with **Rajasthan Single Sign-On (RajSSO)** authentication portal replica.

---

## 🏛️ SSO Authentication & Demo Credentials

The portal is modeled directly after the authentic Government of Rajasthan SSO portal (`sso.rajasthan.gov.in/signin`). 

Credentials have been configured for the **R4C Grid** in [`src/config/credentials.ts`](file:///Users/kaivalya/Downloads/r4c/src/config/credentials.ts):

| Role | SSO ID | Password | Department / Badge |
|---|---|---|---|
| 🛡️ **R4C Grid Administrator** | `r4c.admin` | `R4C@CipherCrew2026` | Cyber Security Operations Lead (`R4C-CC-ADMIN-01`) |
| 👮 **Station House Officer (SHO)** | `sho.r4c` | `R4CPolice@2026` | Rajasthan Police (`RJ-R4C-SHO-101`) |
| 🔍 **Investigating Officer (IO)** | `io.r4c` | `R4CInvestigate@2026` | Rajasthan Police (`RJ-R4C-IO-8812`) |
| 📝 **Duty Officer (DO)** | `do.r4c` | `R4CDuty@2026` | Roznamcha / Police Station (`RJ-R4C-DO-4421`) |
| 🔬 **Forensic Specialist** | `cyber.expert` | `R4CCyber@2026` | RFSL / Cyber Forensics (`RFSL-R4C-552`) |
| ⚖️ **Public Prosecutor** | `prosecutor.r4c` | `R4CLegal@2026` | Prosecution Department (`DP-R4C-991`) |
| 🏛️ **Judicial Magistrate** | `judge.court` | `R4CJuris@2026` | Rajasthan Judiciary (`RHJS-R4C-2026`) |
| 🌐 **Citizen / Public** | `citizen.r4c` | `Citizen@2026` | Public Reporting (`JAN-AADHAAR-R4C`) |

*Default pre-filled captcha code: `639256` (supports audio captcha voice output and refresh).*

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start Vite local development server
npm run dev

# Build for production
npm run build
```
