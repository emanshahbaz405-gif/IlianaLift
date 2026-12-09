"use strict";
const loader=document.getElementById("loader");
window.addEventListener("load",()=>{ if(loader){ loader.style.opacity="0"; window.setTimeout(()=>{loader.style.display="none";},500); } });

const menuBtn=document.getElementById("menuBtn");
const navMenu=document.getElementById("navMenu");
if(menuBtn && navMenu){
 menuBtn.addEventListener("click",()=>{
  const isOpen=navMenu.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded",String(isOpen));
  menuBtn.setAttribute("aria-label",isOpen?"Close navigation menu":"Open navigation menu");
  const icon=menuBtn.querySelector("i");
  if(icon){icon.classList.toggle("fa-bars",!isOpen);icon.classList.toggle("fa-xmark",isOpen);}
 });
 navMenu.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
  navMenu.classList.remove("open");menuBtn.setAttribute("aria-expanded","false");
  const icon=menuBtn.querySelector("i");if(icon){icon.classList.add("fa-bars");icon.classList.remove("fa-xmark");}
 }));
}

if("IntersectionObserver" in window){
 const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add("show");revealObserver.unobserve(entry.target);}
 }),{threshold:.12});
 document.querySelectorAll(".reveal").forEach(el=>revealObserver.observe(el));
}else{document.querySelectorAll(".reveal").forEach(el=>el.classList.add("show"));}

document.querySelectorAll(".faq-question").forEach(button=>button.addEventListener("click",()=>{
 const item=button.parentElement;const willOpen=!item.classList.contains("open");
 document.querySelectorAll(".faq-item").forEach(other=>{other.classList.remove("open");const q=other.querySelector(".faq-question");if(q)q.setAttribute("aria-expanded","false");});
 if(willOpen){item.classList.add("open");button.setAttribute("aria-expanded","true");}
}));

const form=document.getElementById("contactForm");
const statusBox=document.getElementById("formStatus");
if(form && statusBox){
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const name=document.getElementById("name").value.trim();
  const phone=document.getElementById("phone").value.trim();
  const email=document.getElementById("email").value.trim();
  const service=document.getElementById("service").value;
  const message=document.getElementById("message").value.trim();
  const normalizedPhone=phone.replace(/[\s().-]/g,"");
  const validPhone=/^(\+?98|0098|0)?9\d{9}$/.test(normalizedPhone);
  const showError=message=>{
   statusBox.style.display="block";statusBox.style.background="#fff0f0";
   statusBox.style.color="#b42318";statusBox.textContent=message;
  };
  if(!name||!phone||!service||!message){showError("Please complete all required fields.");return;}
  if(!validPhone){showError("Enter a valid Iranian mobile number, for example +98 912 000 0000.");return;}
  if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){showError("Please enter a valid email address.");return;}
  const body=[
   "New inquiry from the IlianaLift website","",
   "Name: "+name,"Phone: "+phone,"Email: "+(email||"Not provided"),
   "Requested service: "+service,"","Project details:",message
  ].join("\n");
  const subject=encodeURIComponent("Consultation / quotation request — "+name);
  statusBox.style.display="block";statusBox.style.background="#fff8e8";
  statusBox.style.color="#76551c";
  statusBox.textContent="Your email application will open with this inquiry. The website does not yet receive or store online submissions.";
  window.location.href="mailto:info@IlianaLift.ir?subject="+subject+"&body="+encodeURIComponent(body);
 });
}
const sections=document.querySelectorAll("section[id]");
const navLinks=document.querySelectorAll("#navMenu a[href^='#']");
let ticking=false;
window.addEventListener("scroll",()=>{
 if(ticking)return;ticking=true;
 window.requestAnimationFrame(()=>{
  let current="";sections.forEach(section=>{if(window.scrollY>=section.offsetTop-120)current=section.id;});
  navLinks.forEach(link=>{link.classList.toggle("active",link.getAttribute("href")==="#"+current);});
  const topBtn=document.getElementById("topBtn");
  if(topBtn)topBtn.style.display=window.scrollY>500?"flex":"none";
  ticking=false;
 });
},{passive:true});
const topBtn=document.getElementById("topBtn");
if(topBtn)topBtn.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
