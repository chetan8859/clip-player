// Install the site as an app: the browser's own question where there is one, otherwise the steps for this device.
(()=>{let ask=null,done=false;const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,phone=ios||/Android/.test(ua),tell=()=>dispatchEvent(new Event('installable'));
const app=()=>done||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;tell()});addEventListener('appinstalled',()=>{ask=null;done=true;tell()});
const steps=()=>ios?'If you already have a plan here, first copy your study code: open the dashboard (the circle in the corner, if it is closed) and press your name at the top. Then press the Share button of the browser and Add to Home Screen. The app starts empty, so type the code there.'
 :/Android/.test(ua)?'Open the menu of the browser (three dots), then press Add to home screen or Install app.'
 :/Firefox/.test(ua)?'Firefox may not offer this. Open this page in Chrome or Edge and press Install there. It starts empty there: open your progress with your study code, which is on the People page of the dashboard.'
 :/Macintosh/.test(ua)&&!/Chrome|Edg/.test(ua)?'If you already have a plan here, first copy your study code from the People page of the dashboard. Then choose File, Add to Dock. The app starts empty, so type the code there.'
 :'Open the menu of the browser (three dots) and look for Install, or press the install sign at the right end of the address bar. If the app is already installed, the menu shows Open instead.';
window.StudyInstall={app,phone,ready:()=>!!ask,offer:()=>!app()&&(!!ask||ios),name:phone?'Add to home screen':'Install on this computer',
 // 'yes', 'no', or the steps to show
 go:async()=>{if(!ask)return steps();const e=ask;ask=null;try{await e.prompt();const r=(await e.userChoice).outcome;tell();return r==='accepted'?'yes':'no'}catch{return steps()}}}})();
