export const oils = [
    [
        'น้ำมันคาโนล่า',
        'ดูแลหลอดเลือด คุมไตรกลีเซอไรด์'
    ],
    [
        'น้ำมันรำข้าว',
        'ลดการดูดซึมคอเลสเตอรอล'
    ],
    [
        'น้ำมันมะกอก',
        'ลดไขมันเลว ป้องกันไขมันสะสม'
    ]
];
export function reviewFrame(p) {
    const index = p < .25 ? 0 : p < .5 ? 1 : 2;
    const t = Math.max(0, Math.min(1, (p - .52) / .46));
    return {
        index,
        clear: -0.12 + 1.42 * (t * t * (3 - 2 * t))
    };
}
