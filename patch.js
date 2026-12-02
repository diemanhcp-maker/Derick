/* patch.js: đặt SAU js2.js */
T.vi.tapname="Bấm vào tên mình để chat với {n} thật";
T.en.tapname="Tap my name to chat with real {n}";
Object.assign(T.vi,{delq:"Xóa cuộc chat này?",delok:"Xóa",delbody:"Cuộc chat “{t}” sẽ bị xóa vĩnh viễn và không thể khôi phục.",waitdel:"Hãy đợi trả lời xong rồi hãy xóa nhé.",attach:"Đính kèm ảnh, Word, PDF, txt",webt:"Cho phép tìm trên web"});
Object.assign(T.en,{delq:"Delete this chat?",delok:"Delete",delbody:"The chat “{t}” will be permanently deleted and cannot be restored.",waitdel:"Wait for the reply to finish before deleting.",attach:"Attach images, Word, PDF, txt",webt:"Allow web search"});

/* dịch các thông báo cố định sang tiếng Anh khi chọn English */
var LOC=[["Xin lỗi, ","Sorry, "],["Lỗi máy chủ","Server error"],["Đã xóa cuộc chat.","Chat deleted."],["Đang tìm trên web...","Searching the web..."],["Tệp đính kèm quá lớn, hãy thử ít tệp hoặc tệp nhỏ hơn.","Attachment is too large. Try fewer or smaller files."],["Tối đa 5 tệp mỗi tin nhắn.","Maximum 5 files per message."],["PDF quá lớn (tối đa 2.5 MB).","PDF is too large (max 2.5 MB)."],["Không đọc được tệp.","Could not read the file."],["Đã tắt tìm web, Miku trả lời nhanh hơn.","Web search is off, replies will be faster."],["Miku được phép tìm trên web.","Web search is on."],["Đã lưu mật khẩu.","Password saved."]];
function loc(s){if(lang!=="en")return s;LOC.forEach(function(p){s=s.split(p[0]).join(p[1]);});return s;}
var _toast=toast;toast=function(t){_toast(loc(t));};
var _esc=esc;esc=function(s){return _esc(loc(s));};

askDelete=function(c){
  if(busy){toast(tr("waitdel"));return;}
  delTarget=c;
  $("mtext").textContent=tr("delbody").replace("{t}",c.title);
  $("modal").classList.add("show");$("mcancel").focus();
};
var _ap=applyUI;
applyUI=function(){
  _ap();
  document.querySelector("#modal h3").textContent=tr("delq");
  $("mcancel").textContent=tr("cancel");$("mok").textContent=tr("delok");
  $("attach").title=tr("attach");$("web").title=tr("webt");
  document.documentElement.lang=lang;
};
/* nhân vật luôn trả lời đúng ngôn ngữ đã chọn trong Settings */
var _sp=sysPrompt;
sysPrompt=function(){
  var s=_sp();
  if(mode==="a"){
    var L=lang==="vi"?"Vietnamese":"English";
    s=s.split(" unless the user clearly writes in another language.").join(".");
    s+=" LANGUAGE RULE: write every reply in "+L+", even if the user writes in another language, unless they explicitly ask you to switch.";
  }
  return s;
};
/* báo rõ khi trang chạy trên GitHub Pages (không có máy chủ chatbot) */
var _call=callAI;
callAI=async function(b){
  var r=await _call(b);
  if(r&&(r.status===404||r.status===405)){
    var m=lang==="vi"?"(Trang này đang chạy trên GitHub Pages nên không có máy chủ chatbot. Hãy mở bản đã deploy trên Vercel.)":"(This page runs on GitHub Pages, which has no chatbot server. Open the version deployed on Vercel.)";
    return new Response(new ReadableStream({start:function(c){c.enqueue(new TextEncoder().encode("data: "+JSON.stringify({type:"content_block_delta",delta:{type:"text_delta",text:m}})+"\n\n"));c.close();}}));
  }
  return r;
};
applyUI();renderChat();renderHist();

/* ghim chat (dán vào cuối patch.js) */
save=function(){
  chats.sort(function(a,b){return (b.pin?1:0)-(a.pin?1:0)||b.updated-a.updated;});
  chats=chats.slice(0,50);
  var copy=chats.map(function(c){return {id:c.id,title:c.title,updated:c.updated,m:c.m,ch:c.ch,hm:c.hm,pin:!!c.pin,messages:c.messages.map(function(m){return {role:m.role,content:storable(m.content),ui:m.ui?{text:m.ui.text,files:m.ui.files}:undefined};})};});
  try{localStorage.setItem("miku_chats",JSON.stringify(copy));}catch(e){}
  renderHist();
};
var _rh=renderHist;
renderHist=function(){
  _rh();
  var q=($("q").value||"").toLowerCase();
  var L=chats.filter(function(c){return (c.m||"d")===mode&&c.title.toLowerCase().indexOf(q)>=0;});
  Array.prototype.forEach.call($("hist").querySelectorAll(".h"),function(row,i){
    var c=L[i];if(!c)return;
    var b=document.createElement("button");b.textContent="📌";
    b.title=lang==="vi"?(c.pin?"Bỏ ghim":"Ghim"):(c.pin?"Unpin":"Pin");
    if(c.pin)b.style.opacity="1";
    b.onclick=function(ev){ev.stopPropagation();c.pin=!c.pin;save();};
    row.insertBefore(b,row.children[1]);
  });
};
chats.sort(function(a,b){return (b.pin?1:0)-(a.pin?1:0)||b.updated-a.updated;});
renderHist();
