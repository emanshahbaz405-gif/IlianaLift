/* =========================
   LOADER
========================= */
function hideLoader(){
  const loader=document.getElementById("loader");
  if(!loader || loader.dataset.done) return;
  loader.dataset.done="1";
  loader.style.opacity="0";
  setTimeout(function(){ loader.style.display="none"; },500);
}
setTimeout(hideLoader,3000);
window.addEventListener("load",function(){ setTimeout(hideLoader,700); });



/* =========================
   MOBILE MENU
========================= */

const menuBtn=document.getElementById("menuBtn");
const navMenu=document.getElementById("navMenu");

menuBtn.addEventListener("click",function(){

navMenu.classList.toggle("open");
menuBtn.setAttribute("aria-expanded",navMenu.classList.contains("open")?"true":"false");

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
menuBtn.setAttribute("aria-expanded","false");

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
button.setAttribute("aria-expanded","false");

button.addEventListener("click",function(){

const item=button.parentElement;

document.querySelectorAll(".faq-item").forEach(function(other){

if(other!==item){
other.classList.remove("open");
}

});

item.classList.toggle("open");

document.querySelectorAll(".faq-question").forEach(function(q){
q.setAttribute("aria-expanded",q.parentElement.classList.contains("open")?"true":"false");
});

});

});


/* =========================
   CONTACT FORM — WHATSAPP
========================= */
const form=document.getElementById("contactForm");
const statusBox=document.getElementById("formStatus");
const phoneInput=document.getElementById("phone");
const WHATSAPP_NUMBER="989126030734";

if(phoneInput){
  phoneInput.addEventListener("input",function(){
    const fa="۰۱۲۳۴۵۶۷۸۹", ar="٠١٢٣٤٥٦٧٨٩";
    this.value=this.value
      .replace(/[۰-۹]/g,d=>String(fa.indexOf(d)))
      .replace(/[٠-٩]/g,d=>String(ar.indexOf(d)))
      .replace(/[^0-9+]/g,"");
  });
}

if(form && statusBox){
  form.addEventListener("submit",function(e){
    e.preventDefault();
    const name=document.getElementById("name").value.trim();
    const phone=document.getElementById("phone").value.trim().replace(/[\s-]/g,"");
    const email=document.getElementById("email").value.trim();
    const service=document.getElementById("service").value;
    const message=document.getElementById("message").value.trim();
    const validPhone=/^(?:\+98|0098|0)?9\d{9}$|^0\d{10}$/.test(phone);

    if(!name || !phone || !service || !message || !validPhone){
      statusBox.style.display="block";
      statusBox.style.background="#fff0f0";
      statusBox.style.color="#b42318";
      statusBox.textContent="لطفاً فیلدهای ضروری را تکمیل و شماره تماس معتبر وارد کنید.";
      return;
    }

    const text=[
      "درخواست جدید از سایت ایلیانا لیفت",
      "",
      "نام: "+name,
      "شماره تماس: "+phone,
      email ? "ایمیل: "+email : "",
      "خدمت: "+service,
      "توضیحات: "+message
    ].filter(Boolean).join("\n");
    const url="https://wa.me/"+WHATSAPP_NUMBER+"?text="+encodeURIComponent(text);

    statusBox.style.display="block";
    statusBox.style.background="#e9f9ef";
    statusBox.style.color="#16794c";
    statusBox.textContent="پیام درخواست آماده شد؛ در واتساپ دکمه ارسال را بزنید.";

    const win=window.open(url,"_blank");
    if(win){ win.opener=null; }
    else { window.location.href=url; }
  });
}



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
