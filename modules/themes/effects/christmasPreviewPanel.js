/* Temporary local preview controls. Values live only for this theme session. */
export function createChristmasPreviewPanel(village,env=globalThis){
  if(!['localhost','127.0.0.1','[::1]'].includes(env.location?.hostname))return {dispose(){}};
  const {document}=env;
  const style=document.createElement('style');
  style.textContent=`
    body.christmas-preview-hide-patients #scrollTableWrapper{display:none!important}
    .christmas-preview-panel{position:fixed;top:110px;right:12px;z-index:9990;width:290px;
      max-height:70vh;overflow:auto;padding:12px;background:#142b2ff5;color:#fff;border:1px solid #91b8ae;
      border-radius:10px;font:13px system-ui;box-shadow:0 4px 20px #0006}
    .christmas-preview-panel summary{cursor:pointer;font-weight:700}
    .christmas-preview-panel button{margin:4px 3px 4px 0;padding:6px 9px;cursor:pointer;
      background:#284b4c;color:#fff;border:1px solid #789a92;border-radius:5px;font:inherit}
    .christmas-preview-panel label{display:block;margin-top:9px}
    .christmas-preview-panel input{display:block;width:100%;margin:5px 0}
    .christmas-preview-panel p{margin:8px 0;font-size:12px}
    @media print{.christmas-preview-panel{display:none!important}}
  `;
  const panel=document.createElement('details');
  panel.className='christmas-preview-panel';
  panel.open=true;
  const summary=document.createElement('summary');
  summary.textContent='Pruebas de Navidad · local';
  const hint=document.createElement('p');
  hint.textContent='Ajustes temporales. Cada vehículo sustituye la prueba anterior.';
  panel.append(summary,hint);
  const settings={visitorScale:1,pickupScale:1,pickupOffset:0};
  const sliders=[];
  function refresh(){env.dispatchEvent(new env.Event('resize'));}
  function button(label,action){
    const node=document.createElement('button');
    node.type='button';node.textContent=label;node.addEventListener('click',action);
    panel.append(node);
    return node;
  }
  const feed=button('Ocultar pacientes',()=>{
    const hidden=document.body.classList.toggle('christmas-preview-hide-patients');
    feed.textContent=hidden?'Mostrar pacientes':'Ocultar pacientes';
    feed.setAttribute('aria-pressed',String(hidden));
    refresh();
  });
  feed.setAttribute('aria-pressed','false');
  for(const [model,label] of [['ambulance','Ambulancia'],['ram-2500','RAM'],['silverado','Silverado'],['civic','Civic'],['jimny','Jimny + araña']]){
    button(label,()=>{refresh();village.previewVehicle(model);});
  }
  button('Detener animación',()=>village.stopPreview());
  function slider(key,title,min,max,step,format){
    const label=document.createElement('label'),caption=document.createElement('span'),input=document.createElement('input');
    input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);
    const updateLabel=()=>{caption.textContent=title+' · '+format(settings[key]);};
    input.value=String(settings[key]);updateLabel();
    input.addEventListener('input',()=>{
      settings[key]=Number(input.value);updateLabel();village.setPreviewSettings(settings);
    });
    label.append(caption,input);panel.append(label);
    sliders.push(()=>{input.value=String(settings[key]);updateLabel();});
  }
  const percent=value=>Math.round(value*100)+' %';
  slider('visitorScale','Tamaño de conductores',.5,1.8,.05,percent);
  slider('pickupScale','Tamaño de vehículos civiles',.6,1.5,.05,percent);
  slider('pickupOffset','Estacionamiento de vehículos civiles',-100,100,2,value=>value+' px');
  button('Restablecer ajustes',()=>{
    Object.assign(settings,{visitorScale:1,pickupScale:1,pickupOffset:0});
    sliders.forEach(reset=>reset());village.setPreviewSettings(settings);
  });
  const status=document.createElement('p');
  status.setAttribute('role','status');panel.append(status);
  const update=()=>{
    const state=village.getStatus();
    status.textContent=state.visible
      ?(state.delivery&&state.delivery!=='idle'?'Entrega · '+state.delivery:(state.pickupModel||'Escena')+' · '+(state.pickup==='idle'?state.ambulance:state.pickup))
      :'Animaciones ocultas por falta de espacio. Puedes ocultar pacientes.';
  };
  document.head.append(style);document.body.append(panel);
  update();
  const timer=env.setInterval(update,500);
  return {dispose(){
    env.clearInterval(timer);panel.remove();style.remove();
    document.body.classList.remove('christmas-preview-hide-patients');
    refresh();
  }};
}
