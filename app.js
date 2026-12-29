(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const pick = pair => pair[lang === "zh" ? 0 : 1];
  const word = key => pick(lab.text[key]);
  const icon = (id,cls="") => '<svg aria-hidden="true" class="icon '+cls+'"><use href="#'+id+'"/></svg>';
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const external = url => ' href="'+escape(url)+'" target="_blank" rel="noopener noreferrer"';
  let lang = new URL(location.href).searchParams.get("lang")==="en" ? "en" : "zh";
  let filter = "all", expanded = false;
  const menu = $(".menu"), nav = $("#navigation"), detail = $("#detail");
  const setMenu = open => {
    menu.setAttribute("aria-expanded",open);
    menu.innerHTML = icon(open?"close":"menu");
    nav.classList.toggle("opened",open);
  };
  menu.onclick = () => setMenu(menu.getAttribute("aria-expanded")!=="true");
  document.addEventListener("click", e => {
    if(!menu.contains(e.target) && menu.getAttribute("aria-expanded")==="true")setMenu(false);
  },true);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && menu.getAttribute("aria-expanded")==="true"){setMenu(false);menu.focus();}
  });
  const finder=$("#finder"), query=$("#query"), matches=$("#matches");
  function search(){
    const terms=query.value.toLowerCase().trim().split(/\s+/);
    const hits=lab.readings.filter(row=>{
      const topic=lab.topics.find(t=>t.id===row[0]);
      const text=[...row.slice(0,5),...row.slice(6),...topic.title].join(" ").toLowerCase()
        .replaceAll("hyperbolic","hyperbolic 双曲").replaceAll("poincaré","poincaré poincare 庞加莱");
      return terms.every(s=>text.includes(s));
    });
    const local=lab.publications.filter(p=>{
      const text=[p.short,p.title,p.authors,p.venue,p.year,p.doi,p.summary].join(" ").toLowerCase();
      return terms.every(s=>text.includes(s));
    });
    matches.innerHTML=local.map(p=>paper(p.title,p.venue,p.year,word("publications")+" · "+p.authors,p.url)).join("")+
      hits.map(p=>paper(p[3],p[1],p[2],p[4],p[5])).join("");
    if(window.createCine)local.forEach((p,i)=>{
      const featured=p.exhibit&&p.featured!==false;
      if(!featured&&p.url)return;
      const a=matches.children[i];
      a.href=featured?"#publications/"+p.id:"#publications";
      a.removeAttribute("target");
      a.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey)finder.close()};
    });
    $("#find-status").textContent=[local.length&&word("publications")+" · "+local.length,hits.length&&word("reading")+" · "+hits.length].filter(Boolean).join("　/　")||word("empty");
    matches.scrollTop=0;
  }
  function findPaper(){
    if(document.querySelector("dialog[open]"))return;
    setMenu(false);query.value="";search();finder.showModal();query.focus();
  }
  $(".search-btn").onclick=findPaper;
  query.oninput=search;
  finder.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();finder.close();return}
    const results=$$("#matches a");
    if(!results.length){if(e.key==="Enter"&&e.target===query)e.preventDefault();return;}
    let current=results.indexOf(document.activeElement);
    if(e.key==="Enter"&&e.target===query){e.preventDefault();results[0].click()}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      e.preventDefault();
      current+=e.key==="ArrowDown"?1:-1;
      if(current===-1)query.focus();else results[current<0?results.length-1:current%results.length].focus();
    }
  });
  finder.addEventListener("submit",e=>{if(!e.submitter)e.preventDefault()});
  document.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();findPaper()}
  });
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{
    if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}
  }));
  function renderShell(){
    document.documentElement.lang=lang==="en"?"en":"zh-CN";
    document.title=word("name")+" · "+word("univ")+" | SMI Lab";
    $('meta[name="description"]').content=word("bio");
    $("#university").href=lang==="en"?"https://en.swjtu.edu.cn/":"https://www.swjtu.edu.cn/";
    $$("[data-i]").forEach(el=>el.textContent=word(el.dataset.i));
    $$("[data-label]").forEach(el=>el.setAttribute("aria-label",word(el.dataset.label)));
    $$("[data-lang]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.lang===lang));
    query.placeholder=word("query");
    $(".search-btn").title=word("search")+" (Ctrl / ⌘ K)";
  }
  if(window.createCine){
    window.createCine({pick,word,icon,external,escape,paper,setMenu,renderShell,
      language:()=>lang,setLanguage:value=>{lang=value}});
    return;
  }
  const header=$("header");
  const sections=$$("nav a").map(link=>({link,element:$(link.hash)}));
  let active=$("nav [aria-current]"),positions=[],pageHeight=0;
  function currentSection(){
    const y=scrollY;
    let next=positions[0]?.link;
    for(const {link,top} of positions){
      if(top>y+innerHeight*(link.hash==="#research" ? .5 : .32))break;
      next=link;
    }
    if(y+innerHeight>=pageHeight-4)next=positions.at(-1)?.link;
    header.classList.toggle("lift",y>10);
    if(next===active)return;
    active?.removeAttribute("aria-current");
    next?.setAttribute("aria-current","location");
    active=next;
  }
  function measureSections(){
    positions=sections.filter(({link})=>!link.hidden).map(({link,element})=>
      ({link,top:element.getBoundingClientRect().top+scrollY}));
    pageHeight=document.documentElement.scrollHeight;
    currentSection();
  }
  // Recompute on layout changes (language, reading filters, font loading).
  // Scrolling the canvas never needs to measure the other sections.
  const layout=new ResizeObserver(measureSections);
  for(const {element} of sections)layout.observe(element);
  layout.observe(document.body);
  window.addEventListener("scroll",currentSection,{passive:true});
  window.addEventListener("resize",()=>{if(innerWidth>900)setMenu(false);measureSections()});
  const story=createStory({pick,word,icon,area:id=>{
    filter=id;expanded=true;reading();$("#reading").scrollIntoView();
  }});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const enter="IntersectionObserver" in window?new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      enter.unobserve(target);
      if(!motion.matches&&target.animate)target.animate([
        {opacity:0,transform:"translateY(24px)"},
        {opacity:1,transform:"translateY(0)"}
      ],{duration:700,delay:Number(target.dataset.delay||0),fill:"backwards",easing:"cubic-bezier(.2,.72,.18,1)"});
    });
  },{threshold:.025}):null;
  function topics(){
    $(".topics").innerHTML=lab.topics.map((t,i)=>
      '<article><button class="topic" aria-haspopup="dialog"><span class="thumb"><img src="assets/'+t.art+'.webp" alt="" width="1000" height="625"><span class="number">0'+(i+1)+'</span></span>'+
      '<span class="topic-name">'+escape(pick(t.title))+icon("external")+'</span></button><p>'+escape(pick(t.summary))+'</p></article>').join("");
    $$(".topic").forEach((button,i)=>button.onclick=()=>{
      const topic=lab.topics[i], links=lab.readings.filter(p=>p[0]===topic.id).slice(0,3);
      $("#dialog-content").innerHTML='<div class="kicker">'+escape(pick(topic.title))+'</div><h2 id="detail-title">'+escape(pick(topic.question))+'</h2><p>'+escape(pick(topic.detail))+'</p><h3>'+word("related")+'</h3>'+links.map(p=>'<a'+external(p[5])+'>'+escape(p[3])+icon("external")+'</a>').join("");
      detail.showModal();
      detail.scrollTop=0;
    });
  }
  function paper(title,venue,year,description,url){
    return '<a class="paper"'+external(url)+'><span class="venue">'+escape(venue)+' <span>'+escape(year)+'</span></span><span class="paper-body"><strong lang="en">'+escape(title)+'</strong><span>'+escape(description)+'</span></span>'+icon("external")+'</a>';
  }
  function reading(){
    const papers=lab.readings.filter(p=>filter==="all"||filter===p[0]);
    $$(".filters button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.topic===filter));
    const limit=5;
    $("#library").innerHTML=papers.slice(0,expanded?papers.length:limit).map(p=>paper(p[3],p[1],p[2],p[4]+"　·　"+pick([p[6],p[7]]),p[5])).join("");
    $$("#library .paper").forEach((node,i)=>{node.dataset.delay=38*(i%5);enter?.observe(node)});
    const more=$(".more");
    more.parentElement.hidden=papers.length<=limit;
    more.setAttribute("aria-expanded",expanded);
    more.innerHTML=(expanded?word("fewer"):word("more")+" "+papers.length+" "+word("papers"))+icon("arrow",expanded?"up":"down");
  }
  $(".more").onclick=()=>{
    expanded=!expanded; reading();
    if(!expanded)$("#reading").scrollIntoView();
  };
  function group(){
    for(const [key,list] of [["people",lab.members],["publications",lab.publications]]){
      $("#"+key).hidden=!list.length;
      $('nav a[href="#'+key+'"]').hidden=!list.length;
    }
    $(".members").innerHTML=lab.members.map(m=>'<article><h3>'+(m.url?'<a'+external(m.url)+'>'+escape(pick(m.name))+icon("external")+'</a>':escape(pick(m.name)))+'</h3><p>'+escape(pick(m.role))+'</p></article>').join("");
    $(".papers").innerHTML=lab.publications.map(p=>paper(p.title,p.venue,p.year,p.authors,p.url)).join("");
    $(".gallery-link").hidden=!lab.publications.some(p=>p.exhibit);
    $(".gallery-link").href="gallery.html?lang="+lang;
    $("#contact").hidden=!lab.email;
    if(lab.email){$("#contact").href="mailto:"+lab.email;$("#contact span").textContent=lab.email}
  }
  function render(){
    renderShell();
    $(".filters").innerHTML=[{id:"all",title:lab.text.all},...lab.topics].map(t=>'<button data-topic="'+t.id+'">'+pick(t.title)+'</button>').join("");
    $$(".filters button").forEach(b=>b.onclick=()=>{filter=b.dataset.topic;expanded=false;reading()});
    topics();group();reading();measureSections();story();
    $$(".topics article").forEach((node,i)=>{node.dataset.delay=90*i;enter?.observe(node)});
  }
  $$("[data-lang]").forEach(b=>b.onclick=()=>{
    const anchor = $("nav [aria-current]");
    const section = anchor && $(anchor.hash);
    const delta = section?.getBoundingClientRect().top;
    lang=b.dataset.lang;
    const u=new URL(location.href);
    if(lang==="en")u.searchParams.set("lang","en");else u.searchParams.delete("lang");
    try{history.replaceState(null,"",u)}catch{}
    render();
    if(section && section.id!=="home")scrollBy({top:section.getBoundingClientRect().top-delta,behavior:"instant"});
  });
  render();
  $$(".sectiontitle,.reading-intro,.about-body,.institution").forEach(node=>enter?.observe(node));
})();
