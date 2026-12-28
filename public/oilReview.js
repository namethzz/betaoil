// One continuous pass, with a short ease at both ends.
export function reviewFrame(progress, aspect=1.78) {
    const t = Math.max(0, Math.min(1, progress));
    const eased = t * t * (3 - 2 * t);
    const base=-.07+1.99*(.45*t+.55*eased);
    const offset=base-1.095;
    const x=base-.73*offset*Math.exp(-((offset/.35)**2));
    // Compress the time spent inside each constriction, continuously in
    // either scroll direction. Match the camera used by both renderers.
    const scale=.5+2/(40*Math.tan(Math.PI/12)*aspect);
    const wide=aspect>1.4;
    const speed=(site,width)=>{
        const d=x-(.5+site*scale);
        return d*Math.exp(-((d/width)**2));
    };
    return { clear:x+.48*speed(wide ? -.12 : -.4,.092)+.77*speed(wide ? .32 : .18,.107) };
}
