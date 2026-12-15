#!/bin/sh
cd "$(dirname "$0")" || exit 1
echo "网页版启动中…"
echo "  本机   http://127.0.0.1:8099"
IP=$(node -e "const os=require('os');const n=os.networkInterfaces();for(const k in n)for(const a of n[k])if(a.family==='IPv4'&&!a.internal){console.log(a.address);process.exit(0)}" 2>/dev/null)
[ -n "$IP" ] && echo "  局域网 http://$IP:8099"
exec node serve.js
