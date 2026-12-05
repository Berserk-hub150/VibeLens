(()=>{
  const hostId='vibelens-widget';let previous='';
  function update(){
    if(location.href===previous&&document.getElementById(hostId))return;previous=location.href;
    document.getElementById(hostId)?.remove();
    const parts=location.pathname.split('/').filter(Boolean);
    if(parts.length<2||!document.querySelector('meta[name="octolytics-dimension-repository_nwo"], meta[name="octolytics-dimension-repository_id"], [data-repository-hovercards-enabled]'))return;
    const host=document.createElement('div');host.id=hostId;const root=host.attachShadow({mode:'closed'});
    const style=document.createElement('style');style.textContent=':host{position:fixed;bottom:22px;right:22px;z-index:2147483640;font:13px system-ui;color:#e6edf3}button{background:#161b22;color:#e6edf3;border:1px solid #53627a;padding:10px 15px;border-radius:20px;box-shadow:0 4px 18px #0005;font:600 13px system-ui;cursor:pointer}button:hover{border-color:#a78bfa}section{display:none;width:min(390px,calc(100vw - 44px));background:#161b22;border:1px solid #53627a;border-radius:14px;padding:5px;margin-bottom:8px;box-shadow:0 8px 30px #0005}section.open{display:block}iframe{width:100%;height:min(610px,calc(100vh - 100px));border:0;border-radius:8px}';
    const panel=document.createElement('section');const frame=document.createElement('iframe');frame.title='VibeLens AI attribution dashboard';panel.append(frame);const button=document.createElement('button');button.textContent='VibeLens ◇';button.setAttribute('aria-expanded','false');button.addEventListener('click',()=>{const open=panel.classList.toggle('open');button.setAttribute('aria-expanded',String(open));if(open&&!frame.getAttribute('src'))frame.src=chrome.runtime.getURL('popup.html')+'#'+encodeURIComponent(location.href);});root.append(style,panel,button);document.body.append(host);
  }
  // GitHub uses client-side navigation. Keep observer work bounded.
  let pending=false;const observer=new MutationObserver(()=>{if(!pending){pending=true;setTimeout(()=>{pending=false;update();},250);}});observer.observe(document.documentElement,{childList:true,subtree:true});update();
})();
