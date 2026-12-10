#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
read -r -p 'Admin email: ' email
read -r -s -p 'Admin password (12+ characters): ' password; echo
read -r -s -p 'Confirm password: ' confirm; echo
if [[ "$password" != "$confirm" ]]; then echo 'Passwords do not match'; exit 1; fi
printf '%s\n%s' "$email" "$password" | node --input-type=module -e '
import fs from "node:fs";
import {makeHash} from "./server/auth.mjs";
const input=fs.readFileSync(0,"utf8");const i=input.indexOf("\n");const email=input.slice(0,i).trim().toLowerCase(),password=input.slice(i+1);
if(!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(email)||password.length<12||password.length>256){console.error("Invalid email or password length.");process.exit(1);}
let old=fs.existsSync(".env")?fs.readFileSync(".env","utf8"):"";
old=old.split(/\r?\n/).filter(line=>!/^\s*(?:export\s+)?ADMIN_(EMAIL|PASSWORD_HASH)\s*=/.test(line)).join("\n").trimEnd();
const next=old+"\nADMIN_EMAIL="+email+"\nADMIN_PASSWORD_HASH="+makeHash(password)+"\n";
fs.writeFileSync(".env.admin-temp",next,{mode:0o600,flag:"wx"});fs.renameSync(".env.admin-temp",".env");fs.chmodSync(".env",0o600);console.log("PASS: Admin configured. Restart server to apply credentials.");'
unset password confirm
