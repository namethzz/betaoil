import React, { lazy, Suspense, useState, useEffect, Component } from 'react';
import { topics, questions } from './content.js';
import { frontArtwork } from './artwork.js';

const ProductScene = lazy(() => import('./ProductScene.jsx'));
const navigation = [['overview','ภาพรวม'],['information','ข้อมูลผลิตภัณฑ์'],['references','แหล่งอ้างอิง'],['faq','คำถามที่พบบ่อย']];

function Arrow({ diagonal = false }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={diagonal ? 'M6 18 18 6M7 6h11v11' : 'M4 12h15m-6-6 6 6-6 6'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function Logo() { return <a className="logo" href="#overview" aria-label="Beta Oil หน้าแรก"><span className="logo-mark">β</span><span>BETA<span className="logo-light"> OIL</span><small>DESIGN PROTOTYPE</small></span></a>; }

function Header() {
  const [open,setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown',onKey);
    return () => window.removeEventListener('keydown',onKey);
  },[open]);
  return <header className="header"><div className="header-inner"><Logo/><button className="menu-toggle" type="button" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="navigation">{open ? 'ปิด' : 'เมนู'} <span>{open ? '×' : '☰'}</span></button><nav id="navigation" className={open ? 'nav open' : 'nav'} aria-label="เมนูหลัก">{navigation.map(([id,label])=><a key={id} href={'#'+id} onClick={()=>setOpen(false)}>{label}</a>)}</nav><span className="header-tag"><span className="status-dot"/> INTERNAL REVIEW</span></div></header>;
}

function PackageMock() {
  if (frontArtwork) return <div className="package-composition artwork-composition"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="package-shadow"/><div className="artwork-box"><img src={frontArtwork} alt="ภาพอ้างอิงบรรจุภัณฑ์ Beta Oil ด้านหน้า" width="1120" height="800" fetchPriority="high"/><span aria-hidden="true" className="artwork-edge"/></div><div className="stage-label"><span>FRONT ARTWORK / REFERENCE</span><span>REVIEW ONLY</span></div></div>;
  return <div className="package-composition" role="img" aria-label="ภาพจำลองกล่องสีทอง ไม่ใช่ฉลากจริง">
    <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="package-shadow"/>
    <div className="package-box"><div className="package-side"><span>β</span><span>CONCEPT</span></div><div className="package-front"><span className="package-caption">PACKAGING CONCEPT</span><div className="package-emblem">β</div><div className="package-name">BETA<br/><i>OIL</i></div><div className="package-line"/><span className="package-bottom">DESIGN STUDY<br/>NOT FINAL ARTWORK</span></div><div className="package-top"/></div>
    <div className="stage-label"><span>01 / FORM STUDY</span><span>PROCEDURAL MOCKUP</span></div>
  </div>;
}

class SceneBoundary extends Component {
  constructor(props){super(props);this.state={error:false};}
  static getDerivedStateFromError(){return {error:true};}
  render(){return this.state.error ? <div className="scene-fallback"><PackageMock/><p role="status">ไม่สามารถเปิด 3D ได้ ยังสามารถอ่านข้อมูลด้านล่างได้ตามปกติ</p></div> : this.props.children;}
}

function ProductStage() {
  const [active,setActive] = useState(false);
  return <div className="hero-visual"><div className="visual-top"><span className="eyebrow"><span className="status-dot"/> INTERACTIVE LAB</span><span>01 — 03</span></div>
    <div className="visual-stage">
      {active ? <SceneBoundary><Suspense fallback={<div className="scene-fallback"><PackageMock/><p role="status">กำลังเตรียมมุมมอง 3D…</p></div>}><ProductScene/></Suspense></SceneBoundary> : <PackageMock/>}
    </div>
    <div className="visual-bottom"><div><span className="small-label">3D PRODUCT VIEW</span><p>รูปทรงจำลอง · ด้านอื่นรอข้อมูล</p></div><button className="view-button" onClick={()=>setActive(!active)} aria-pressed={active}>{active ? 'ปิด 3D' : 'เปิดมุมมอง 3D'}<span>{active ? '×' : '↗'}</span></button></div>
  </div>;
}

function Hero() {return <section id="overview" className="hero section-width"><div className="hero-copy"><div className="eyebrow"><span className="short-rule"/> DIGITAL EXPERIENCE / 01</div><h1>BETA OIL<br/><em>เบต้าออยล์</em><span className="gold-dot">.</span></h1><p className="hero-description">ต้นแบบหน้าข้อมูลผลิตภัณฑ์เสริมอาหาร Beta Oil สำหรับทบทวนการจัดวางข้อมูล ฉลาก และมุมมองบรรจุภัณฑ์สามมิติ</p><div className="hero-actions"><a className="primary-button" href="#information">สำรวจโครงสร้างข้อมูล <Arrow/></a><a className="text-link" href="#references">ดูแนวทางอ้างอิง <Arrow diagonal/></a></div><div className="hero-index"><span>01</span> INFORMATION <span>02</span> EXPLORATION <span>03</span> TRANSPARENCY</div></div><ProductStage/></section>;}

function Information(){return <section className="section-width information" id="information"><div className="section-heading"><div><p className="eyebrow"><span className="short-rule"/> INFORMATION ARCHITECTURE / 02</p><h2>ข้อมูลสำคัญ<br/><em>อยู่ในที่ที่ค้นหาได้</em></h2></div><p>จัดเนื้อหาเป็นหมวดหมู่ เพื่อให้ผู้ใช้อ่านข้อมูลพื้นฐานก่อน และเปิดรายละเอียดเพิ่มเติมเมื่อจำเป็น ข้อมูลในต้นแบบเป็นเพียงโครงสร้างรอการตรวจสอบ</p></div><div className="topic-list">{topics.map(topic=><article className="topic" key={topic.number}><div className="topic-number">{topic.number}</div><div className="topic-title"><span className="small-label">{topic.label}</span><h3>{topic.title}</h3></div><div className="topic-content"><p>{topic.description}</p><details><summary>ดูหัวข้อข้อมูล <span aria-hidden="true">+</span></summary><ul>{topic.fields.map(f=><li key={f}>{f}</li>)}</ul></details></div></article>)}</div></section>;}

function References(){return <section className="reference-band" id="references"><div className="section-width reference-inner"><div><p className="eyebrow"><span className="short-rule"/> TRANSPARENCY / 03</p><h2>หลักฐาน<br/>ที่มีขอบเขต<span className="gold-dot">.</span></h2><p>แนวทางจัดแสดงข้อมูลที่แยกประเภทอย่างชัดเจน ไม่ตีความหลักฐานเกินขอบเขต และไม่ใช้ข้อมูลที่ยังไม่ได้รับการตรวจสอบ</p></div><div className="reference-stack">{[['A','ข้อมูลจากฉลาก','ตรวจสอบกับฉลากที่ได้รับอนุมัติ'],['B','งานวิจัยส่วนประกอบ','ไม่ใช่หลักฐานรับรองผลิตภัณฑ์สำเร็จรูป'],['C','งานวิจัยผลิตภัณฑ์','ระบุหลักฐานตรงและข้อจำกัด หากมี']].map(([id,title,desc])=><div key={id} className="reference-row"><span className="reference-letter">{id}</span><div><h3>{title}</h3><p>{desc}</p></div><span className="pending">รอตรวจสอบ</span></div>)}</div></div></section>;}

function Faq(){return <section className="section-width faq" id="faq"><div><p className="eyebrow"><span className="short-rule"/> QUESTIONS / 04</p><h2>คำถาม<br/><em>ที่พบบ่อย</em></h2><p className="faq-intro">เกี่ยวกับขอบเขตและการใช้งานต้นแบบ</p></div><div className="faq-list">{questions.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>;}

export default function App(){return <><a className="skip" href="#main">ข้ามไปเนื้อหาหลัก</a><div className="review-banner">DESIGN CONCEPT <span>—</span> ต้นแบบสำหรับทบทวนโดยทีม Relife Solutions Co., Ltd. · ไม่ใช่เว็บไซต์ทางการ</div><Header/><main id="main"><Hero/><div className="section-width divider"><span>DESIGN WITH CLARITY</span><span>01 — 04</span></div><Information/><References/><Faq/></main><footer className="footer"><div className="section-width footer-inner"><Logo/><p>โครงการต้นแบบสำหรับทีม Relife Solutions Co., Ltd. · ไม่ใช่การระบุผู้ผลิตหรือเจ้าของแบรนด์ · ข้อมูลรอตรวจสอบ</p><a href="#overview">กลับด้านบน ↑</a></div></footer></>;}
