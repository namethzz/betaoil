import { smoothBulge, ease } from './bloodPlaque.js';

const {sin, sqrt, abs, min, max, exp} = Math;
const clamp = x => min(1,max(0,x));
const lobe = x => 1/(1+x*x);

// The field stores half-depth. Its gradients give the surface normal and
// also drive the displacement of the cells visible through the liquid.
export function createLiquid(canvas, still) {
    const ctx = canvas.getContext('2d');
    let pixels, field, roughness, coverage, offsets, lens, snapshot, empty=true, previous, last, drift=0;
    let quality=1, slow=0;
    return function paint(ms, front, scale, sites, halfHeight, source) {
        const dt = min(.06,max(0,(ms-(last??ms))/1000));
        last=ms;
        // The trailing film follows the meniscus with a short viscous lag.
        previous = still ? front : (previous??front) + (front-(previous??front))*(1-exp(-dt*10));
        const strain=still ? 0 : .07*Math.tanh((front-previous)*9);
        const tail=front-.88-strain*clamp((1.88-front)*6);
        if(front<=0 || tail>=1){
            if(!empty) ctx.clearRect(0,0,canvas.width,canvas.height);
            empty=true;
            return;
        }
        const started=performance.now();
        const mobile=canvas.clientWidth<760;
        const d=quality*min(1.6,devicePixelRatio);
        const w=Math.round(min(quality*(mobile?620:1120),canvas.clientWidth*d));
        const h=Math.round(min(quality*(mobile?216:320),canvas.clientHeight*d));
        if(w<4||h<4) return;
        if(!pixels||w!==pixels.width||h!==pixels.height){
            canvas.width=w;
            canvas.height=h;
            pixels=ctx.createImageData(w,h);
            field=new Float32Array(w*h);
            coverage=new Uint8ClampedArray(w*h);
            offsets=new Float32Array(w);
            roughness=new Float32Array(w);
            if(source){
                lens=document.createElement('canvas');
                snapshot=document.createElement('canvas');
                snapshot.width=w;
                snapshot.height=h;
                lens.width=w;
                lens.height=h;
            }
        }
        empty=false;
        const data=pixels.data;
        data.fill(0);
        field.fill(0);
        if(!still) drift+=dt*(.38+abs(strain)*8);
        const phase=front*10+drift;
        const radius=h*halfHeight*2;
        const aspect=canvas.clientHeight*w/(canvas.clientWidth*h);
        const start=max(0,Math.floor(tail*w)), end=min(w,Math.ceil(front*w));
        let travel=0;
        for(let i=0;i<end;i++){
            const x=(i+.5)/w, u=(x-.5)/scale;
            const top=h*.5-radius*(1-smoothBulge(u,1,1,sites));
            const bottom=h*.5+radius*(1-smoothBulge(u,-1,1,sites));
            const gap=(bottom-top)*.5;
            travel+=max(.36,gap/radius)*16/w;
            if(x<=tail||x>=front) continue;
            const a=travel-phase, b=1.73*travel-1.24*phase;
            const roll=sin(a+.64*sin(b)), eddy=sin(2.3*b+roll);
            // One continuous rear surface. The thinner end drifts sideways
            // and rounds off before the wider body follows it through the gap.
            const rear=clamp((x-tail)/(.32+.52*strain));
            const wake=1-ease(rear);
            const tip=clamp(rear/.15);
            const taper=(.24+.76*ease(rear))*sqrt(tip*(2-tip));
            const sway=.23*sin(phase*.71+rear*3.7)+.09*roll;
            const curl=.18*sin(b-.7)+.11*eddy;
            const lead=(front-x)/min(.145,max(.04,gap*aspect/w*1.12));
            const nose=max(0,1-lead);
            const center=(top+bottom)*.5+gap*(.083*roll+.035*eddy+wake*sway-curl*nose*nose);
            const width=gap*(.78+.056*sin(b+.8)+.026*eddy-.55*strain);
            const extent=min(width*taper*sqrt(1-nose*nose),center-top-.5,bottom-center-.5);
            if(extent<=0) continue;
            const twist=.21*sin(a+1)+.09*sin(3*b);
            const amplitude=.86+.10*roll+.043*sin(4*b);
            offsets[i]=gap*(.12*roll+.055*eddy);
            // Fractional coverage keeps the outline smooth even when the
            // shading buffer is scaled down on a slower phone.
            roughness[i]=min(1,.24+extent*.011);
            const feather=1.12/quality;
            const low=max(1,Math.floor(center-extent-feather));
            const high=min(h-1,Math.ceil(center+extent+feather));
            for(let j=low;j<high;j++){
                const dy=j+.5-center;
                const edge=extent-abs(dy);
                if(edge<=-feather) continue;
                coverage[j*w+i]=255*ease(clamp(.5+.5*edge/feather));
                const y=dy/max(extent,1);
                const depth=max(.0001,1-y*y);
                const q=y+twist*(1-y*y);
                const fold=lobe((q-.24*roll)*3.8);
                const ripple=lobe((y+.48+.18*eddy)*6);
                field[j*w+i]=extent*sqrt(depth)*(amplitude+.15*fold-.065*ripple+.08*q*eddy);
            }
        }
        for(let j=1;j<h-1;j++){
            for(let i=start;i<end;i++){
                const p=j*w+i, z=field[p];
                if(!z) continue;
                const dx=((i?field[p-1]:z)-(i<w-1?field[p+1]:z))*.5*aspect;
                const dy=(field[p-w]-field[p+w])*.5;
                const nz=1/sqrt(1+dx*dx+dy*dy);
                const nx=dx*nz, ny=dy*nz;
                const rx=2*nx*nz, ry=2*ny*nz;
                const rim=(1-nz)**3;
                const focus=roughness[i];
                const key=lobe((ry+.71+.2*rx)*12*focus)*lobe((rx+.28)*2.8);
                const fill=lobe((ry-.62+.29*rx)*9*focus)*lobe((rx-.35)*2);
                const glint=lobe((rx-.54)*9)*lobe((ry+.42)*8);
                const surface=clamp(z*.32);
                const light=(key*1.08+fill*.59+glint)*surface*(.42+.58*focus)+rim*.38;
                const amber=clamp(.26+.49*nz+.21*ry-.18*nx+.19*lobe((ry+rx)*3));
                const k=p*4;
                data[k]=182+104*amber+125*light;
                data[k+1]=68+166*amber+146*light;
                data[k+2]=4+11*amber+230*light*light;
                data[k+3]=coverage[p]*clamp(.23+.52*amber+.65*light+.32*rim);
            }
        }
        ctx.putImageData(pixels,0,0);
        // Reproject strips from the current frame without reading GPU pixels.
        if(source && lens && source.width && source.height){
            const copy=snapshot.getContext('2d');
            copy.clearRect(0,0,w,h);
            copy.drawImage(source,0,source.height*.25,source.width,source.height*.5,0,0,w,h);
            const c=lens.getContext('2d');
            c.clearRect(0,0,w,h);
            for(let x=start;x<end;x+=4){
                const sw=min(4,end-x);
                c.drawImage(snapshot,x,0,sw,h,x,offsets[x]-.09*h,sw,h*1.18);
            }
            ctx.globalCompositeOperation='source-atop';
            ctx.globalAlpha=.29;
            ctx.drawImage(lens,0,0);
            ctx.globalAlpha=1;
            ctx.globalCompositeOperation='source-over';
        }
        if(!still&&quality>.65){
            slow=max(0,slow+(performance.now()-started>8?1:-1));
            if(slow>=10){quality*=.8;slow=0}
        }
    };
}
