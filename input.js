// Only pointerdown scores a physical tap. Safari may need the release gesture
// for audio, but its double-tap or pinch should not move the playing surface.
export function bindInput(game,button,isControl,punch,wakeAudio){
  game.addEventListener('pointerdown',e=>{
    if(e.button===0&&!isControl(e.target))punch();
  });
  function preventZoom(e){
    if(e.cancelable&&!isControl(e.target))e.preventDefault();
  }
  function release(e){
    if(isControl(e.target))return;
    wakeAudio();
    if(e.type==='touchend'&&e.cancelable)e.preventDefault();
  }
  game.addEventListener('pointerup',release);
  game.addEventListener('touchend',release,{passive:false});
  game.addEventListener('gesturestart',preventZoom,{passive:false});
  game.addEventListener('dblclick',preventZoom);
  // Keep keyboard and assistive clicks working without counting a second hit.
  button.addEventListener('click',e=>{
    if(e.detail===0&&!isControl(e.target))punch();
  });
}
