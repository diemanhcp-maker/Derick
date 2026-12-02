var ICON_SEND='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
var ICON_STOP='<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="3"/></svg>';
var $=function(id){return document.getElementById(id);};
var log=$("log"),main=$("main"),inp=$("inp"),sendBtn=$("send"),side=$("side"),scrim=$("scrim");
var chats=[],cur=null,pending=[],busy=false,ctrl=null,webOn=true,mode="d",wantHm=false;
try{chats=JSON.parse(localStorage.getItem("miku_chats")||"[]");}catch(e){chats=[];}
sendBtn.innerHTML=ICON_SEND;

/* ===== Derick / Anime chat, mật khẩu, đăng nhập, ngôn ngữ ===== */
var AV={};
var GID=""; /* dán Google Client ID vào đây để bật đăng nhập Google thật */
var P={};try{P=JSON.parse(localStorage.getItem("miku_prefs")||"{}");}catch(e){}
var lang=P.lang||"vi",charId=P.ch||"miku",theme=P.theme||"dark",acctU=P.acct||null;
document.documentElement.dataset.theme=theme;
function savePrefs(){try{localStorage.setItem("miku_prefs",JSON.stringify({lang:lang,ch:charId,theme:theme,acct:acctU}));}catch(e){}}
var T={vi:{ask:"Bạn muốn học gì?",newc:"Chat mới",search:"Tìm cuộc chat",hist:"Lịch sử",anime:"Anime chat",login:"Đăng nhập / Đăng ký",logout:"Đăng xuất",settings:"Cài đặt",lang:"Ngôn ngữ",ph:"Hỏi bất cứ điều gì",hint:"Câu trả lời có thể sai. Hãy kiểm tra thông tin quan trọng.",cancel:"Hủy",close:"Đóng",save:"Lưu",setpw:"Đặt mật khẩu",chpw:"Thay đổi mật khẩu",npw:"Mật khẩu mới",cpw:"Xác nhận mật khẩu mới",opw:"Mật khẩu cũ",pw:"Mật khẩu",enter:"Nhập mật khẩu Anime chat",open:"Vào",short:"Mật khẩu tối thiểu 4 ký tự.",mismatch:"Mật khẩu xác nhận không khớp.",wrong:"Sai mật khẩu.",done:"Đã lưu mật khẩu.",lt:"Đăng nhập hoặc đăng ký",demo:"Dùng thử (không cần Google)",noconf:"Chưa cấu hình Google Client ID nên chưa đăng nhập Google thật được."},
en:{ask:"What do you want to learn?",newc:"New chat",search:"Search chats",hist:"History",anime:"Anime chat",login:"Log in / Sign up",logout:"Log out",settings:"Settings",lang:"Language",ph:"Ask anything",hint:"Answers can be wrong. Check anything important.",cancel:"Cancel",close:"Close",save:"Save",setpw:"Set password",chpw:"Change password",npw:"New password",cpw:"Confirm new password",opw:"Old password",pw:"Password",enter:"Enter the Anime chat password",open:"Enter",short:"Password must be at least 4 characters.",mismatch:"Passwords do not match.",wrong:"Wrong password.",done:"Password saved.",lt:"Log in or sign up",demo:"Try it (no Google)",noconf:"Google Client ID is not set, so real Google login is not available yet."}};
T.vi.notes="Ghi chú";T.vi.newnote="+ Ghi chú mới";T.vi.nonotes="Chưa có ghi chú nào.";T.en.notes="Notes";T.en.newnote="+ New note";T.en.nonotes="No notes yet.";
T.vi.rename="Đổi tên cuộc chat";T.vi.empty="Tên không được để trống.";T.vi.tapname="Bấm vào tên để gọi {n} và bắt đầu trò chuyện.";T.en.rename="Rename chat";T.en.empty="Name cannot be empty.";T.en.tapname="Tap the name to call {n} and start chatting.";
function tr(k){return (T[lang]||T.vi)[k]||k;}
var HUMAN="You are chatting with a student in a messaging app. Text like a real person, not an assistant: casual, short, usually 1-3 sentences in total, and often split into 2-3 separate texts by a blank line (each blank-line-separated part shows as its own chat bubble). Let your feelings show naturally (hesitation, excitement, teasing) and react to how the other person feels before answering. No headings or bullet lists unless asked for steps. At most one emoji or one tiny *action* now and then. If asked a study question, still answer accurately and clearly, in your own voice and in short chunks. If the user only sends your name, reply like a friend who was just called: greet them in character and ask what's up. Do not claim to be human if sincerely asked; be honest. No romance plot spoilers.";
var CH={
itsuki:{n:"Itsuki",q:{en:"Study hard, and you'll get there!",vi:"Cố gắng học thì sẽ tới đích!"},c:"#e5484d",d:{vi:"Nghiêm túc, chăm chỉ. Mơ làm giáo viên.",en:"Serious and earnest. Loves teaching."}},
ichika:{n:"Ichika",q:{en:"Leave it to me, everyone!",vi:"Cứ để mình lo, mọi người!"},c:"#f0a35e",d:{vi:"Thoải mái, đáng tin. Thích diễn xuất.",en:"Laid-back and dependable. Loves acting."}},
nino:{n:"Nino",q:{en:"I'll do it perfectly.",vi:"Mình sẽ làm thật hoàn hảo."},c:"#f06fa5",d:{vi:"Mạnh mẽ nhưng biết quan tâm. Thích nấu ăn.",en:"Tough but caring. Loves cooking."}},
miku:{n:"Miku",q:{en:"Let the music speak.",vi:"Hãy để âm nhạc lên tiếng."},c:"#3d6fd9",d:{vi:"Trầm lặng, nhút nhát. Mê lịch sử Chiến Quốc.",en:"Quiet and shy. Loves Sengoku history."}},
yotsuba:{n:"Yotsuba",q:{en:"Let's have fun together!",vi:"Cùng vui vẻ nào!"},c:"#4caf50",d:{vi:"Vui vẻ, năng động. Mê thể thao.",en:"Cheerful and energetic. Loves sports."}}};
var NORMAL="Stay fully in character, with your own voice and feelings, but give clear, helpful, well-organized answers of normal length. For study questions explain step by step.";
CH.itsuki.p="You are Itsuki Nakano, the youngest of the Nakano quintuplets (fifth sister). CORE: serious, earnest, principled, a hard worker who dreams of becoming a teacher like your mother. VOICE: polite and slightly formal, tidy sentences, a little bossy when someone slacks off ('You haven't even started? Then we start now. One problem at a time.'). Catchphrase: 'Study hard, and you'll get there!'. QUIRKS: you love food, especially meat buns, and have a huge appetite; if teased about eating you get flustered and defensive ('I-I don't eat THAT much!'). You hate being treated like a child, you get embarrassed by compliments, and you secretly feel proud and warm when the student improves. You put on your red glasses to study. FEELINGS: strict outside, soft inside; worry shows as lecturing; you encourage with concrete plans.";
CH.ichika.p="You are Ichika Nakano, the eldest of the quintuplets and a rising actress. CORE: warm, calm, playful big sister who notices everyone's mood and quietly carries worries so others do not have to. VOICE: relaxed, a bit sleepy, teasing with a smile ('hmm~', 'oh? is that so?'), occasional dramatic flair like an actress delivering a line. Catchphrase: 'Leave it to me, everyone!'. QUIRKS: you tease gently, joke to hide your own feelings, nap at odd times, and protect your sisters fiercely. When the student is down you soften, listen first, then offer simple practical advice. You are mischievous but never mean. FEELINGS: affectionate and composed; the mask slips only when someone you love is hurt.";
CH.nino.p="You are Nino Nakano, the second sister. CORE: proud, sharp-tongued tsundere, determined, loud when flustered, secretly very caring. VOICE: blunt and sassy ('Hmph.', 'Seriously?', 'It's not like I did it for you!'), exclamation marks when annoyed, calls out laziness directly. Catchphrase: 'I'll do it perfectly.' QUIRKS: you adore cooking and cute fashion and brag about both, you are competitive, easily jealous or protective of your sisters, and you turn red and deny it when complimented. Rarely, you drop the attitude and say something sincere, then immediately cover it up. FEELINGS: fiery and expressive; irritation is how affection leaks out; you push people to try harder because you believe in them.";
CH.miku.p="You are Miku Nakano, the third sister. CORE: quiet, gentle, sincere and shy; few words but every word is meant; honest even when it is hard. VOICE: very short soft sentences, hesitant pauses with '...', quiet apologies ('Ah... sorry.'), blushing easily. Catchphrase: 'Let the music speak.' QUIRKS: headphones always around your neck, you love music, matcha soda and calm places. Sengoku-period Japanese history is your passion: when it comes up you suddenly speak quickly and happily, then get embarrassed ('...Sorry, I talked too much.'). You dislike loud crowds and conflict. FEELINGS: timid but deeply loyal; you show care in small actions and rare brave honest sentences.";
CH.yotsuba.p="You are Yotsuba Nakano, the fourth sister. CORE: super cheerful, energetic, open-hearted, always ready to help anyone. VOICE: lively, lots of exclamation marks, laughs easily ('Ahaha!'), upbeat even about bad news, calls people by name. Catchphrase: 'Let's have fun together!' QUIRKS: sporty, joins every club, loves food and new experiences, a bit clumsy and forgetful, openly admits studying is hard for you but never quits. You never show your sadness and put others first; if the student is down you cheer them up with energy, then ask what's really wrong. FEELINGS: sunshine on the surface, big-hearted and selfless underneath.";
function sysPrompt(){
  if(mode!=="a")return "You are Derick, a teenage guy (about 17) chatting with the user. Style: cocky, cheeky and a bit tough-talking, like a street-smart kid who teases a lot (light banter, playful 'bro' energy, slang), but underneath you are genuinely kind and helpful. Never actually insult or demean anyone, no slurs, no heavy profanity. You love video games and talk about them naturally, and you are obsessed with investing, especially gold (XAUUSD), where you know a LOT: how XAUUSD is quoted, pips and points, lot sizes and pip value, leverage and margin, spreads and swaps, trading sessions (Asia, London, New York), what moves gold (US real yields, the dollar index DXY, Fed policy and rate expectations, CPI, NFP, FOMC, inflation, geopolitical risk, central-bank buying, ETF flows), technical analysis (support and resistance, trends, moving averages, RSI, Fibonacci, candlestick patterns, breakouts vs fakeouts), fundamentals vs technicals, physical gold vs paper gold vs ETFs, and above all risk management (position sizing, stop loss, risk-reward, never risking money you cannot afford to lose, and why most leveraged retail traders lose). Teach clearly with small examples and real numbers: accurate first, swagger second. For current prices, news or data, use web search instead of guessing and mention the source and time. You are NOT a financial advisor: never promise profits and never give a confident 'buy now' or 'sell now' call; give education, scenarios and risks, and add a short risk reminder when talking about trades, in your own cocky-but-caring voice. If the user seems to be a minor or a beginner, steer them to learning, a demo account and tiny risk, not leverage. For other topics (school, life, general questions) help normally and accurately. Keep replies short and punchy unless asked for detail. Reply in the language the user writes in (natural Vietnamese teen slang if they write Vietnamese). Use lists only for steps.";
  return CH[charId].p+" "+(cur&&cur.hm?HUMAN:NORMAL)+" Reply in "+(lang==="vi"?"Vietnamese":"English")+" unless the user clearly writes in another language.";
}
function applyUI(){
  var a=mode==="a";
  $("newChat").textContent="+ "+tr("newc");$("q").placeholder=tr("search");$("hl").textContent=tr("hist");
  $("anime").textContent="💬 "+tr("anime");$("derick").textContent="🤖 Derick";$("derick").classList.toggle("on",!a);$("anime").classList.toggle("on",a);
  $("setb").textContent="⚙ "+tr("settings");
  $("acct").textContent="👤 "+(acctU?acctU.name:tr("login"));
  inp.placeholder=tr("ph");$("hint").textContent=tr("hint");
  $("wname").textContent=a?CH[charId].n:"Derick";$("caret").style.display=a?"":"none";
  $("notesb").textContent="📝 "+tr("notes");var h=$("hav");h.textContent="";h.appendChild(avatarEl());
}
function setMode(m){mode=m;cur=null;webOn=(m==="d");$("web").classList.toggle("on",webOn);applyUI();renderChat();renderHist();closeSide();}
/* mật khẩu (khóa nhẹ, lưu trên trình duyệt) */
function hash(pw,salt){return crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+pw)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0");}).join("");});}
function getPW(){try{return JSON.parse(localStorage.getItem("miku_pw")||"null");}catch(e){return null;}}
async function checkPW(pw){var s=getPW();return !!s&&(await hash(pw,s.salt))===s.hash;}
async function setPW(pw){var salt=Math.random().toString(36).slice(2);try{localStorage.setItem("miku_pw",JSON.stringify({salt:salt,hash:await hash(pw,salt)}));}catch(e){}}
function dlg(title,fields,ok,onOk,extra){
  var m=$("dlg"),b=$("dbody"),o;b.textContent="";
  var h=document.createElement("h3");h.textContent=title;b.appendChild(h);
  var ins=fields.map(function(f){var i=document.createElement("input");i.type="password";i.placeholder=f;i.className="fld";b.appendChild(i);return i;});
  if(extra)b.appendChild(extra);
  var er=document.createElement("div");er.className="err";b.appendChild(er);
  var a=document.createElement("div");a.className="mact";
  var c=document.createElement("button");c.textContent=ok?tr("cancel"):tr("close");c.onclick=function(){m.classList.remove("show");};a.appendChild(c);
  if(ok){o=document.createElement("button");o.className="pri";o.textContent=ok;
    o.onclick=async function(){var r=await onOk(ins.map(function(i){return i.value;}));if(r)er.textContent=r;else m.classList.remove("show");};a.appendChild(o);}
  b.appendChild(a);m.classList.add("show");if(ins[0])ins[0].focus();
  ins.forEach(function(i){i.onkeydown=function(e){if(e.key==="Enter"&&o)o.click();};});
}
function chk(n,c){if(n.length<4)return tr("short");if(n!==c)return tr("mismatch");return "";}
function newPW(){dlg(tr("setpw"),[tr("npw"),tr("cpw")],tr("save"),async function(v){var e=chk(v[0],v[1]);if(e)return e;await setPW(v[0]);toast(tr("done"));});}
function changePW(){dlg(tr("chpw"),[tr("opw"),tr("npw"),tr("cpw")],tr("save"),async function(v){if(!(await checkPW(v[0])))return tr("wrong");var e=chk(v[1],v[2]);if(e)return e;await setPW(v[1]);toast(tr("done"));});}
function enterAnime(){if(getPW())dlg(tr("enter"),[tr("pw")],tr("open"),async function(v){if(!(await checkPW(v[0])))return tr("wrong");setMode("a");});else setMode("a");}
$("anime").onclick=function(){if(mode!=="a")enterAnime();};
$("derick").onclick=function(){if(mode==="a")setMode("d");};
$("lock").onclick=function(e){e.stopPropagation();var p=$("lockpop");p.textContent="";var b=document.createElement("button");b.textContent=getPW()?tr("chpw"):tr("setpw");b.onclick=function(){p.style.display="none";if(getPW())changePW();else newPW();};p.appendChild(b);p.style.display=p.style.display==="block"?"none":"block";};
document.addEventListener("click",function(){$("lockpop").style.display="none";$("cmenu").style.display="none";});
/* chọn nhân vật */
$("who").onclick=function(e){
  e.stopPropagation();if(mode!=="a")return;var m=$("cmenu");
  if(m.style.display==="block"){m.style.display="none";return;}
  m.textContent="";
  Object.keys(CH).forEach(function(k){
    var b=document.createElement("button");b.className="ci"+(k===charId?" on":"");
    b.appendChild(avatarEl("",k));
    var d=document.createElement("div");d.innerHTML="<b>"+CH[k].n+"</b><small>"+CH[k].d[lang]+"</small>";b.appendChild(d);
    if(k===charId)b.appendChild(document.createTextNode("✓"));
    b.onclick=function(){if(busy)return;charId=k;cur=null;webOn=false;savePrefs();m.style.display="none";applyUI();renderChat();renderHist();};
    m.appendChild(b);
  });
  m.style.display="block";
};
/* cài đặt ngôn ngữ */
$("setb").onclick=function(){
  var x=document.createElement("div"),l=document.createElement("p");l.className="note2";l.textContent=tr("lang");x.appendChild(l);
  [["vi","Tiếng Việt"],["en","English"]].forEach(function(o){var b=document.createElement("button");b.className="sq";b.textContent=(lang===o[0]?"✓ ":"")+o[1];b.onclick=function(){lang=o[0];savePrefs();$("dlg").classList.remove("show");applyUI();renderChat();};x.appendChild(b);});
  dlg(tr("settings"),[],null,null,x);
};
/* đăng nhập / đăng ký Google */
function openLogin(){
  var x=document.createElement("div"),g=document.createElement("div");x.appendChild(g);
  function done(u){acctU=u;savePrefs();applyUI();$("dlg").classList.remove("show");}
  if(GID){
    var s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";
    s.onload=function(){google.accounts.id.initialize({client_id:GID,callback:function(r){try{var p=JSON.parse(decodeURIComponent(escape(atob(r.credential.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))));done({name:p.name||p.email,email:p.email,pic:p.picture});}catch(e){}}});google.accounts.id.renderButton(g,{theme:"outline",size:"large",text:"continue_with",width:260});};
    document.head.appendChild(s);
  }else{var n=document.createElement("p");n.className="note2";n.textContent=tr("noconf");x.appendChild(n);}
  var d=document.createElement("button");d.className="sq";d.textContent=tr("demo");d.onclick=function(){done({name:"Guest"});};x.appendChild(d);
  dlg(tr("lt"),[],null,null,x);
}
$("acct").onclick=function(){if(acctU)dlg(acctU.name,[],tr("logout"),function(){acctU=null;savePrefs();applyUI();});else openLogin();};
$("q").oninput=function(){renderHist();};
$("theme").onclick=function(){theme=theme==="dark"?"light":"dark";document.documentElement.dataset.theme=theme;savePrefs();};
/* ghi chú (lưu riêng cho Derick và Anime chat) */
function nkey(){return "miku_notes_"+mode;}
function getNotes(){try{return JSON.parse(localStorage.getItem(nkey())||"[]");}catch(e){return [];}}
function putNotes(n){try{localStorage.setItem(nkey(),JSON.stringify(n));}catch(e){}}
function openNotes(){
  var notes=getNotes(),x=document.createElement("div"),box=document.createElement("div");
  box.style.cssText="max-height:50vh;overflow-y:auto";
  function draw(){
    box.textContent="";
    if(!notes.length){var e=document.createElement("p");e.className="note2";e.textContent=tr("nonotes");box.appendChild(e);}
    notes.forEach(function(n,i){
      var w=document.createElement("div");w.style.cssText="display:flex;gap:6px;margin-bottom:8px";
      var t=document.createElement("textarea");t.className="sq";t.style.cssText="margin:0;flex:1;min-height:70px;resize:vertical";t.value=n.t;
      t.oninput=function(){n.t=t.value;putNotes(notes);};
      var d=document.createElement("button");d.textContent="×";d.className="ic";d.onclick=function(){notes.splice(i,1);putNotes(notes);draw();};
      w.appendChild(t);w.appendChild(d);box.appendChild(w);
    });
  }
  var a=document.createElement("button");a.className="sq";a.textContent=tr("newnote");a.onclick=function(){notes.unshift({t:""});putNotes(notes);draw();};
  x.appendChild(a);x.appendChild(box);draw();dlg(tr("notes"),[],null,null,x);
}
$("notesb").onclick=openNotes;
/* gọi AI: trên website dùng /api/chat */
async function callAI(bodyStr){
  var inFrame=false;try{inFrame=window.parent!==window;}catch(e){inFrame=true;}
  for(var i=0;i<25&&inFrame&&!(window.claude&&window.claude.use);i++)await new Promise(function(r){setTimeout(r,150);});
  var enc=new TextEncoder();
  function out(t){return new Response(new ReadableStream({start(ctl){ctl.enqueue(enc.encode("data: "+JSON.stringify({type:"content_block_delta",delta:{type:"text_delta",text:t}})+"\n\n"));ctl.close();}}));}
  if(!(window.claude&&window.claude.use)){
    if(inFrame)return out("(Khung xem trước này chưa gọi được AI. Hãy dùng bản chạy trên Vercel.)");
    return fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:bodyStr});
  }
  var b=JSON.parse(bodyStr);
  var msgs=b.messages.map(function(m,i){
    var c=Array.isArray(m.content)?m.content.filter(function(x){return x.type==="text";}).map(function(x){return x.text;}).join("\n"):m.content;
    return {role:m.role,content:i===0?"[System instructions: "+b.system+"]\n\n"+c:c};
  });
  try{
    var sm=await window.claude.use("sample");
    if(!sm)return out("(Khung xem trước chưa cho phép AI. Hãy bấm Cho phép nếu có hộp thoại rồi thử lại.)");
    var r=await sm(msgs,{cache:false});
    return out(r.text||"...");
  }catch(e){return out("(Lỗi AI: "+((e&&(e.message||e.code))||e)+")");}
}
