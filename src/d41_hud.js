/* ================= In-match HUD in the menus' look =================
   The HUD was still in the old amber theme. This moves it to the menus' cyan, Chakra Petch type and square navy panels:
   score panel, kill feed, health, ammo, scorestreaks, messages, banners, the death card, capture prompt and end screen.
   Warnings keep their colours (red damage and enemies, gold headshots, amber "contested" and the bomb). */
const HUD_CSS=`
.hud,#over{--y:#4fd6e8;--y2:#38b6cc;--txt:#e6edf3;--dim:#9fb0c0;--line:rgba(120,170,200,.16);--f:'Chakra Petch','Rajdhani',Arial,sans-serif;--fn:'Chakra Petch','Rajdhani',Arial,sans-serif}
.hud{color:#e6edf3;font-family:'Chakra Petch','Rajdhani',Arial,sans-serif}
.hud .glass,#over .glass{background:linear-gradient(180deg,rgba(10,16,22,.84),rgba(6,10,15,.76));border:1px solid rgba(120,170,200,.16);border-radius:0;box-shadow:0 8px 22px rgba(0,0,0,.35)}
#score{border-left:2px solid #4fd6e8!important}
#score .sh span{font-weight:600;letter-spacing:1.5px;color:#9fb0c0}#score .sh b{font-weight:700;font-size:18px}
#score .sr span{font-weight:600}#score .sr b{font-weight:700}
#feed{font-size:14px;font-weight:600}
#feed div{background:linear-gradient(90deg,rgba(6,10,15,0),rgba(6,10,15,.72) 18%);padding:4px 12px 4px 26px}
#feed .me{background:linear-gradient(90deg,rgba(79,214,232,0),rgba(79,214,232,.32) 18%);box-shadow:inset -2px 0 0 #4fd6e8}
#feed em{color:#9fb0c0;font-weight:500}
#hp small,#ammo #wName,.skh{font-weight:600;letter-spacing:2.5px}
#hp b{font:700 30px/0.85 'Chakra Petch',Arial,sans-serif}
#hp i{height:7px;background:rgba(255,255,255,.12);border-radius:0;transform:skewX(-24deg)}
#hp u{background:linear-gradient(90deg,#bfeef5,#fff)}
#wName{color:#4fd6e8}
#aMag{font:700 52px/0.85 'Chakra Petch',Arial,sans-serif;letter-spacing:-1px}
#aRes{font:600 22px/1 'Chakra Petch',Arial,sans-serif;color:#9fb0c0}
#magBar i{background:#e6edf3;transform:skewX(-24deg)}#magBar i.e{background:rgba(159,176,192,.22)}
#eq{font-weight:600;color:#9fb0c0}#eq b{color:#e6edf3}
.sk{font-weight:600;color:#9fb0c0}
#msg{font:700 40px/1 'Chakra Petch',Arial,sans-serif;letter-spacing:4px;text-shadow:0 2px 12px rgba(0,0,0,.6)}
#sub{color:#cfe3ea;font-weight:600;letter-spacing:2px}
#pops div{font-weight:700;letter-spacing:2px;background:linear-gradient(90deg,rgba(6,10,15,0),rgba(6,10,15,.55),rgba(6,10,15,0))}
#ksBan{--c:#4fd6e8}#ksBan b{font:700 34px/1 'Chakra Petch',Arial,sans-serif}#ksBan span{color:#cfe3ea;font-weight:600}
#hint,#prog{font-weight:600}
#clk{color:#071018;background:#4fd6e8!important;border:0!important;font-weight:700;letter-spacing:2.5px;padding:11px 22px}
#death{border-top:2px solid #ff5a46}#death b{font:700 34px/1 'Chakra Petch',Arial,sans-serif}
#death small,#death p{font-weight:600}
#esBan b{font-family:'Chakra Petch',Arial,sans-serif!important;font-weight:700!important}
.kbtn{border-radius:0!important}
#over h1,#over h2{font-family:'Chakra Petch',Arial,sans-serif}
`;
{const st=document.createElement('style');st.textContent=HUD_CSS;document.head.appendChild(st)}
