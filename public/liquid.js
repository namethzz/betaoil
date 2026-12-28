import { createOptics } from './optics.js';
import { smoothBulge, ease } from './bloodPlaque.js';

const {sin, sqrt, abs, min, max, exp} = Math;
const clamp = x => min(1,max(0,x));
const lobe = x => 1/(1+x*x);

// The field stores half-depth. Its gradients give the surface normal and
// also drive the displacement of the cells visible through the liquid.
export function createLiquid(canvas, still) {
    const ctx = canvas.getContext('2d');
    let optics,energy=0,wetEdge;
    let pixels, field, roughness, coverage, offsets, lens, snapshot, empty=true, previous, last, drift=0, current=2.7;
    let quality=1, slow=0, profile, lastScale, clock=0, surfaceY, ceiling, floor;
    // Fixed channel coordinates prevent the highlights from sliding backward
    // as the deposits subside. Integrate the local area along the vessel.
    function channel(w,scale,sites){
        const wall=sites.map(s=>({...s,front:undefined}));
        const flow=new Float32Array(w), throat=new Float32Array(w);
        let distance=0;
        for(let i=0;i<w;i++){
            const u=((i+.5)/w-.5)/scale;
            const clearance=1-.5*(smoothBulge(u,1,1,wall)+smoothBulge(u,-1,1,wall));
            const pinch=ease(clamp((.78-clearance)/.45));
            throat[i]=pinch;
            distance+=(1-.62*pinch)*16/w;
            flow[i]=distance;
        }
        return {flow,throat};
    }
    return function paint(ms, front, scale, sites, halfHeight, source) {
        const dt = min(.06,max(0,(ms-(last??ms))/1000));
        last=ms;
        // The trailing film follows the meniscus with a short viscous lag.
        previous = still ? front : (previous??front) + (front-(previous??front))*(1-exp(-dt*5.6));
        const strain=still ? 0 : .115*Math.tanh((front-previous)*5);
        // Travel continues between wheel events. Let the current build and
        // coast while keeping both ends tied to the scroll milestones.
        if(!still){
            clock+=dt;
            const drive=clamp(abs(strain)*11);
            energy+=(drive-energy)*(1-exp(-dt*(drive>energy?12:3.5)));
            current+=(2.7+strain*16-current)*(1-exp(-dt*4));
            drift+=dt*current;
        }
        const free=still ? 0 : ease(clamp(front*4))*ease(clamp((1.88-front)*4));
        // Hold the inlet open until the advancing front has crossed the viewport.
        const drain=clamp((front-1.13)/.75);
        // The contact line relaxes more slowly than the bulk. Bound its
        // lag on abrupt jumps and reverse it smoothly when scrolling back.
        const target=1.43*drain-.43;
        wetEdge=still ? target : (wetEdge??target)+(target-(wetEdge??target))*(1-exp(-dt*4.6));
        const lag=.118*Math.tanh((target-wetEdge)*7)*ease(clamp((1-drain)*5));
        front+=free*(.021*sin(drift*.68)+.009*sin(drift*1.18+.4));
        if(front<=0 || drain===1){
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
            coverage=new Uint8Array(w*h);
            offsets=new Float32Array(w);
            roughness=new Float32Array(w);
            surfaceY=new Float32Array(w);
            floor=new Float32Array(w);
            ceiling=new Float32Array(w);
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
        coverage.fill(0);

        const phase=front*9+drift;
        const radius=h*halfHeight*2;
        const aspect=canvas.clientHeight*w/(canvas.clientWidth*h);
        // The lower wetting front runs ahead, then the upper part catches up.
        const headLength=.21+.045*sin(drift*1.52)+.26*strain;
        const rippleTime=drift*.94+drain*3;
        const rearLength=.405+.023*sin(rippleTime)+.72*lag;
        const head=front+headLength*ease(clamp((front-.71)/.34));
        const rearEdge=target-lag-.023*sin(rippleTime)*ease(clamp((1-drain)*4));
        const start=max(0,Math.floor(rearEdge*w)), end=min(w,Math.ceil(head*w));
        if(!profile || profile.flow.length!==w || lastScale!==scale){
            profile=channel(w,scale,sites);
            lastScale=scale;
        }
        const reach=Math.round(w*.135);
        const pulse=1.72*phase;
        for(let i=start;i<end;i++){
            const x=(i+.5)/w, u=(x-.5)/scale;
            const top=h*.5-radius*(1-smoothBulge(u,1,1,sites));
            const bottom=h*.5+radius*(1-smoothBulge(u,-1,1,sites));
            const gap=(bottom-top)*.5;
            const travel=profile.flow[i];
            const pinch=profile.throat[i];
            const pool=max(0,profile.throat[min(w-1,i+reach)]-pinch);
            const release=max(0,profile.throat[max(0,i-reach)]-pinch);
            const surge=sin(travel*1.9-pulse);
            ceiling[i]=top;
            floor[i]=bottom;
            surfaceY[i]=bottom;
            if(x<=rearEdge||x>=head) continue;
            const a=travel-phase, b=1.58*travel-1.34*phase;
            // These crests follow the faster core, overtaking the outer film.
            const core=travel*1.26-phase*1.63;
            const swell=sin(core+.52*sin(b-.8));
            const shoulder=sin(.79*travel-.63*phase+1.3);
            const roll=sin(a+.64*sin(b)), eddy=sin(1.82*b+.67*roll);
            // Drain from above, preserving a shallow film on the lower wall.
            // Surface waves steepen near the leading edge and relax in its wake.
            const lead=clamp((head-x)/headLength);
            const rear=clamp((x-rearEdge)/rearLength);
            const lip=.22*sqrt(1-(1-clamp(lead*10))**2);
            const crest=.78*ease(clamp(lead+.12*sin(phase*1.64+lead*5)*lead*(1-lead)*4));
            // A thin wetting film carries a low capillary ridge. Smaller
            // disturbances overtake it and merge into the main stream.
            let film=1;
            if(rear<1){
                const tip=clamp(rear/.078);
                const wet=.042*sqrt(tip*(2-tip));
                const bead=.054*lobe((rear-.074-.023*sin(rippleTime))*20)*ease(tip);
                const wave=sin(12*rear-rippleTime*1.22+.38*shoulder);
                const wavelet=sin(21*rear-rippleTime*1.79+.48*wave);
                const envelope=4*rear*(1-rear);
                const rise=rear*rear*(2-rear);
                const cap=ease(clamp((rear-.68)/.32));
                const ramp=rise+(1-rise)*cap;
                const wake=ease(clamp(rear/.24))*envelope*(.062*wave+.021*wavelet+.032*roll);
                film=clamp(wet+bead*(1-rear)+.958*ramp+wake);
            }
            const partial=(lip+crest)*film;
            const fill=clamp(partial+partial*(1-partial)*(.24*surge+.19*roll+.12*eddy)*(.34+.66*ease(rear)));
            const extent=max(0,gap-.45)*fill;
            const center=bottom-.45-extent;
            surfaceY[i]=center-extent;
            const compression=pool*.10-pinch*.12+release*.08;
            if(extent<=0) continue;
            const twist=.24*sin(a+1)+.09*sin(1.8*b)+pinch*.16*surge;
            const amplitude=.80+.13*roll+.075*sin(2.1*b)+compression*surge;
            offsets[i]=gap*(.17*roll+.10*swell);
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
                const q=y+(twist+.18*shoulder)*(1-y*y);
                const fold=lobe((q-.33*swell)*3.8);
                const ripple=lobe((y+.44+.26*eddy+.11*roll)*5);
                field[j*w+i]=extent*sqrt(depth)*(amplitude+.12*fold-.063*ripple+.11*q*eddy);
            }
        }
        // Lift small lobes from the free surface. A ballistic arc returns
        // each lobe to the local film. Merge depths before computing normals.
        if(!still && energy>.04){
            for(let n=0;n<4;n++){
                const leading=n<2;
                const t=(clock*(.78+.052*n)+n*.37)%1;
                const flight=t/.48;
                if(flight>=1) continue;
                const zone=leading?headLength:rearLength;
                const x=leading ? head-zone*(.46-.30*flight+.045*sin(n*8))
                    : rearEdge+zone*(.34+.24*flight+.045*sin(n*8));
                const k=Math.floor(x*w);
                if(k<start || k>=end) continue;
                const room=surfaceY[k]-ceiling[k];
                const lift=4*flight*(1-flight);
                const r=min(radius*(.039+.032*(.5+.5*sin(5*n+1))),room*.13)*sqrt(energy);
                if(r<.6) continue;
                const cy=surfaceY[k]+r*1.2-lift*(min(radius*(.24+.12*sin(n*3))*energy,room*.69)+r);
                const rx=r*aspect*(1.38-.43*lift);
                const ry=r*(.85+.29*lift);
                for(let i=max(start,Math.floor(x*w-rx-1));i<min(end,x*w+rx+1);i++){
                    const dx=(i+.5-x*w)/rx;
                    for(let j=max(1,Math.ceil(ceiling[i]),Math.floor(cy-ry-1));j<min(h-1,floor[i]-.5,cy+ry+1);j++){
                        const dy=(j+.5-cy)/ry;
                        const d=1-dx*dx-dy*dy;
                        if(d<=0) continue;
                        const p=j*w+i;
                        const drop=r*sqrt(d);
                        const blend=max(0,r*.59-abs(field[p]-drop));
                        field[p]=max(field[p],drop)+blend*blend/(2.36*r);
                        coverage[p]=max(coverage[p],255*clamp(d*r*.62));
                    }
                }
            }
        }
        if(source && source.width && source.height && optics!==null){
            try{
                if(optics===undefined) optics=createOptics();
                if(optics && optics(ctx,source,w,h,aspect,field,coverage)){
                    budget(started);
                    return;
                }
                optics=null;
            }catch(error){
                optics=null;
                console.warn('Using Canvas oil shading',error);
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
                const grazing=1-nz, rim=grazing*grazing*grazing;
                const focus=roughness[i];
                const key=lobe((ry+.71+.2*rx)*12*focus)*lobe((rx+.28)*2.8);
                const fill=lobe((ry-.62+.29*rx)*9*focus)*lobe((rx-.35)*2);
                const glint=lobe((rx-.54)*9)*lobe((ry+.42)*8);
                const surface=clamp(z*.32);
                const light=(key*.71+fill*.32+glint*.78)*surface*(.42+.58*focus)+rim*.45;
                const amber=clamp(.26+.49*nz+.21*ry-.18*nx+.19*lobe((ry+rx)*3));
                const k=p*4;
                data[k]=182+104*amber+125*light;
                data[k+1]=112+119*amber+143*light;
                data[k+2]=10+15*amber+215*light;
                data[k+3]=coverage[p]*clamp(.17+.46*amber+.74*light+.41*rim);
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
        budget(started);
    };
    function budget(started){
        if(!still&&quality>.65){
            slow=max(0,slow+(performance.now()-started>8?1:-1));
            if(slow>=10){quality*=.8;slow=0}
        }
    }
}
