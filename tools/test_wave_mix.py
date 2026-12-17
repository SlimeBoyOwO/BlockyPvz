from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page()
    page.goto(Path('index.html').resolve().as_uri() + '#west')
    page.wait_for_function('window.__pvz?.R.renderer.info.render.frame>3')
    print(page.evaluate('''()=>{
      const {G,newGame,tick,LEVELS}=__pvz;
      const costs={basic:1,cone:2,bucket:4,pole:3,torch:3,paper:2,door:4,football:5,skeleton:1,dog:3,necro:5,dancer:5,ra:3,slab:2,pharaoh:6,dolphin:3,diver:2,icecar:5,pirate:3,gull:3,impcannon:6,barrel:4,revolver:5,carthelm:6,piano:5,flock:4,miner:4,bull:5,barrelhelm:6,giant:8,brickhelm:6,balloon:3,clown:5,pogo:4,knight:7,joust:9,ladder:5,bungee:6,basketball:6,gentleman:5};
      let checks=0;
      for (const [mode, factor] of Object.entries({easy:1,normal:1.5,hard:2,lunatic:2.5})) {
        for (const l of [5,0,1,2,3,4,6,7]) {
          G.difficulty=mode;newGame(l);
          for(let n=1;n<=__pvz.MAX_WAVE;n++){
            G.waveNext=0;tick(1);
            const types=G.queue.splice(0).flatMap(q=>Array(q.formationSize??1).fill(q.type)),intro=LEVELS[l].intro(n);
            const check=(condition,msg)=>{if(!condition)throw Error([mode,l,n,msg,types])};
            const pool=new Set(Array.from({length:100},(_,i)=>LEVELS[l].roster(n,()=>i/100)));
            check(pool.size>1 && [...pool].every(t=>types.includes(t)), 'missing species');
            check(!intro||types.includes(intro),'intro');
            check(types.reduce((sum,t)=>sum+costs[t],0)===G.waveBudget,'budget');
            if(l===5&&n===15)check(G.waveBudget===Math.round(77*factor/1.2),'factor');
            if(l===5&&n<=2)check(types.includes('basic')&&types.includes('cone'),'west');
            if(l===6&&n>=11)check(['balloon','clown','pogo','knight','joust'].every(t=>types.includes(t)),'night pool roster');
            if(l===7&&n>=10)check(['ladder','bungee','basketball','giant'].every(t=>types.includes(t)),'roof roster');
            if(l===7&&n>=6)check(['clown','gentleman'].every(t=>types.includes(t)),'roof late roster');
            if(l===7&&n<10)check(!types.includes('giant'),'giant early');
            if(l===7&&n===20)check(G.waveBudget===Math.round(114*factor/1.2),'roof factor');
            checks++;
          }
        }
      }
      return checks+' mixed waves OK';
    }'''))
    browser.close()
