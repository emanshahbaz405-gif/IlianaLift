/* =========================
   LOADER
========================= */

window.addEventListener("load",function(){

setTimeout(function(){

const loader=document.getElementById("loader");

loader.style.opacity="0";

setTimeout(function(){
loader.style.display="none";
},500);

},700);

});


/* =========================
   MOBILE MENU
========================= */

const menuBtn=document.getElementById("menuBtn");
const navMenu=document.getElementById("navMenu");

menuBtn.addEventListener("click",function(){

navMenu.classList.toggle("open");

const icon=menuBtn.querySelector("i");

if(navMenu.classList.contains("open")){

icon.classList.remove("fa-bars");
icon.classList.add("fa-xmark");

}else{

icon.classList.remove("fa-xmark");
icon.classList.add("fa-bars");

}

});


document.querySelectorAll("#navMenu a").forEach(function(link){

link.addEventListener("click",function(){

navMenu.classList.remove("open");

const icon=menuBtn.querySelector("i");

icon.classList.remove("fa-xmark");
icon.classList.add("fa-bars");

});

});


/* =========================
   REVEAL ANIMATION
========================= */

const revealObserver=new IntersectionObserver(function(entries){

entries.forEach(function(entry){

if(entry.isIntersecting){

entry.target.classList.add("show");

}

});

},{
threshold:.12
});


document.querySelectorAll(".reveal").forEach(function(el){

revealObserver.observe(el);

});


/* =========================
   FAQ
========================= */

document.querySelectorAll(".faq-question").forEach(function(button){

button.addEventListener("click",function(){

const item=button.parentElement;

document.querySelectorAll(".faq-item").forEach(function(other){

if(other!==item){
other.classList.remove("open");
}

});

item.classList.toggle("open");

});

});


/* =========================
   CONTACT FORM
========================= */
const form=document.getElementById("contactForm");
const statusBox=document.getElementById("formStatus");

form.addEventListener("submit",function(e){
  e.preventDefault();
  const name=document.getElementById("name").value.trim();
  const phone=document.getElementById("phone").value.trim();
  const email=document.getElementById("email").value.trim();
  const service=document.getElementById("service").value;
  const message=document.getElementById("message").value.trim();
  const normalizedPhone=phone.replaceAll(" ","").replaceAll("-","");

  if(!name || !phone || !service || !message){
    statusBox.style.display="block";
    statusBox.style.background="#fff0f0";
    statusBox.style.color="#b42318";
    statusBox.textContent="لطفاً فیلدهای ضروری را تکمیل کنید.";
    return;
  }

  if(normalizedPhone.length!==11 || !normalizedPhone.startsWith("09") || !/^[0-9]+$/.test(normalizedPhone)){
    statusBox.style.display="block";
    statusBox.style.background="#fff0f0";
    statusBox.style.color="#b42318";
    statusBox.textContent="شماره موبایل را با قالب ۱۱ رقمی و با 09 وارد کنید.";
    return;
  }

  const body=[
    "درخواست جدید از وب‌سایت ایلیانا لیفت",
    "",
    "نام: "+name,
    "تلفن: "+phone,
    "ایمیل: "+(email || "ثبت نشده"),
    "خدمت موردنیاز: "+service,
    "",
    "توضیحات پروژه:",
    message
  ].join(String.fromCharCode(10));

  const subject=encodeURIComponent("درخواست مشاوره / استعلام - "+name);
  const mailto="mailto:info@IlianaLift.ir?subject="+subject+"&body="+encodeURIComponent(body);
  statusBox.style.display="block";
  statusBox.style.background="#fff8e8";
  statusBox.style.color="#76551c";
  statusBox.textContent="برنامه ایمیل دستگاه برای ارسال درخواست باز می‌شود. تا زمان اتصال سامانه دریافت آنلاین، ارسال نهایی از طریق ایمیل انجام می‌شود.";
  window.location.href=mailto;
});

/* =========================
   ACTIVE NAV
========================= */

const sections=document.querySelectorAll("section[id]");
const navLinks=document.querySelectorAll("#navMenu a[href^='#']");

window.addEventListener("scroll",function(){

let current="";

sections.forEach(function(section){

const top=section.offsetTop-120;

if(window.scrollY>=top){

current=section.getAttribute("id");

}

});


navLinks.forEach(function(link){

link.classList.remove("active");

if(link.getAttribute("href")==="#"+current){

link.classList.add("active");

}

});

});


/* =========================
   COUNTERS
========================= */

const counters=document.querySelectorAll(".stat-number[data-target]");

const counterObserver=new IntersectionObserver(function(entries){

entries.forEach(function(entry){

if(entry.isIntersecting){

const counter=entry.target;

const target=Number(counter.dataset.target);

let value=0;

const step=Math.max(1,Math.ceil(target/50));

const timer=setInterval(function(){

value+=step;

if(value>=target){

value=target;
clearInterval(timer);

}

counter.textContent=value.toLocaleString("fa-IR")+"+";

},30);

counterObserver.unobserve(counter);

}

});

},{
threshold:.6
});


counters.forEach(function(counter){

counterObserver.observe(counter);

});


/* =========================
   BACK TO TOP
========================= */

const topBtn=document.getElementById("topBtn");

window.addEventListener("scroll",function(){

if(window.scrollY>500){

topBtn.style.display="flex";

}else{

topBtn.style.display="none";

}

});


topBtn.addEventListener("click",function(){

window.scrollTo({
top:0,
behavior:"smooth"
});

});


/* =========================
   START
========================= */

console.log("ILIANALIFT website loaded successfully.");
