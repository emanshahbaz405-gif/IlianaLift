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
   CONTACT FORM — OTP VERIFIED
========================= */
const form=document.getElementById("contactForm");
const statusBox=document.getElementById("formStatus");
const phoneInput=document.getElementById("phone");
const sendOtpBtn=document.getElementById("sendOtpBtn");
const verifyGroup=document.getElementById("otpVerifyGroup");
const otpCodeInput=document.getElementById("otpCode");
const verifyOtpBtn=document.getElementById("verifyOtpBtn");
const otpStatus=document.getElementById("otpStatus");
const otpCountdown=document.getElementById("otpCountdown");
const submitBtn=document.getElementById("contactSubmitBtn");
const WHATSAPP_NUMBER="989126030734";
const API_BASE=document.documentElement.dataset.apiBase || "https://ilianalift-api.ilia-ghasemipor.workers.dev";
const isEnglish=document.documentElement.lang==="en";
let verifiedPhone="";
let verificationToken="";
let resendTimer=null;

function normalizeContactPhone(value){
  const fa="۰۱۲۳۴۵۶۷۸۹",ar="٠١٢٣٤٥٦٧٨٩";
  let phone=String(value||"")
    .replace(/[۰-۹]/g,d=>String(fa.indexOf(d)))
    .replace(/[٠-٩]/g,d=>String(ar.indexOf(d)))
    .replace(/[ ()-]/g,"");
  if(phone.startsWith("+98"))phone="0"+phone.slice(3);
  else if(phone.startsWith("0098"))phone="0"+phone.slice(4);
  else if(phone.startsWith("98"))phone="0"+phone.slice(2);
  if(/^9[0-9]{9}$/.test(phone))phone="0"+phone;
  return /^09[0-9]{9}$/.test(phone)?phone:"";
}
function showOtpStatus(message,isError=false){
  if(!otpStatus)return;
  otpStatus.textContent=message;
  otpStatus.classList.toggle("is-error",isError);
  otpStatus.classList.toggle("is-success",!isError && Boolean(message));
}
function stopResendTimer(){
  if(resendTimer)window.clearInterval(resendTimer);
  resendTimer=null;
  if(otpCountdown)otpCountdown.textContent="";
  if(sendOtpBtn){sendOtpBtn.disabled=false;sendOtpBtn.textContent=isEnglish?"Send verification code":"ارسال کد تأیید";}
}
function startResendTimer(seconds){
  stopResendTimer();
  let remaining=Math.max(0,Number(seconds)||60);
  const update=()=>{
    if(sendOtpBtn){sendOtpBtn.disabled=remaining>0;sendOtpBtn.textContent=remaining>0?(isEnglish?"Resend in ":"ارسال مجدد پس از ")+remaining+"s":(isEnglish?"Resend code":"ارسال مجدد کد");}
    if(otpCountdown)otpCountdown.textContent=remaining>0?(isEnglish?"You can request a new code in ":"امکان ارسال مجدد کد تا ")+remaining+(isEnglish?" seconds":" ثانیه"):"";
    if(remaining<=0){window.clearInterval(resendTimer);resendTimer=null;}
    remaining--;
  };
  update();
  resendTimer=window.setInterval(update,1000);
}
function invalidatePhoneVerification(){
  verifiedPhone="";
  verificationToken="";
  if(submitBtn)submitBtn.disabled=true;
  if(verifyGroup)verifyGroup.hidden=true;
  if(otpCodeInput)otpCodeInput.value="";
  showOtpStatus("");
  stopResendTimer();
}
function otpErrorMessage(code,retryAfter){
  const fa={invalid_phone:"شماره موبایل معتبر وارد کنید.",rate_limited:"محدودیت درخواست فعال است؛ کمی بعد دوباره تلاش کنید.",resend_cooldown:"برای ارسال مجدد "+(retryAfter||60)+" ثانیه صبر کنید.",sms_delivery_failed:"ارسال پیامک ناموفق بود. بعداً دوباره تلاش کنید.",sms_not_configured:"سرویس پیامک هنوز پیکربندی نشده است.",otp_not_configured:"سرویس تأیید شماره هنوز پیکربندی نشده است.",otp_expired:"کد منقضی شده است؛ کد تازه درخواست کنید.",invalid_code:"کد تأیید صحیح نیست.",invalid_input:"اطلاعات واردشده معتبر نیست."};
  const en={invalid_phone:"Enter a valid mobile number.",rate_limited:"Too many requests. Please try again later.",resend_cooldown:"Wait "+(retryAfter||60)+" seconds before requesting another code.",sms_delivery_failed:"The SMS could not be sent. Please try again later.",sms_not_configured:"The SMS service has not been configured yet.",otp_not_configured:"Phone verification is not configured yet.",otp_expired:"The code has expired. Request a new code.",invalid_code:"The verification code is incorrect.",invalid_input:"The submitted information is invalid."};
  const messages=isEnglish?en:fa;
  return messages[code]|| (isEnglish?"Something went wrong. Please try again.":"خطایی رخ داد؛ دوباره تلاش کنید.");
}
let lastNormalizedPhone=normalizeContactPhone(phoneInput?.value);
if(phoneInput){
  phoneInput.addEventListener("input",function(){
    const fa="۰۱۲۳۴۵۶۷۸۹",ar="٠١٢٣٤٥٦٧٨٩";
    this.value=this.value.replace(/[۰-۹]/g,d=>String(fa.indexOf(d))).replace(/[٠-٩]/g,d=>String(ar.indexOf(d))).replace(/[^0-9+]/g,"");
    const next=normalizeContactPhone(this.value);
    if(next!==lastNormalizedPhone)invalidatePhoneVerification();
    lastNormalizedPhone=next;
  });
}
if(sendOtpBtn && phoneInput){
  sendOtpBtn.addEventListener("click",async()=>{
    const phone=normalizeContactPhone(phoneInput.value);
    if(!phone){showOtpStatus(otpErrorMessage("invalid_phone"),true);phoneInput.focus();return;}
    sendOtpBtn.disabled=true;
    showOtpStatus(isEnglish?"Sending verification code…":"در حال ارسال کد تأیید…");
    try{
      const response=await fetch(API_BASE+"/send-otp",{method:"POST",headers:{"content-type":"application/json","accept":"application/json"},body:JSON.stringify({phone})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.ok)throw Object.assign(new Error("otp_send_failed"),{code:data.error,retryAfter:data.retryAfter});
      verifiedPhone="";
      if(submitBtn)submitBtn.disabled=true;
      if(verifyGroup)verifyGroup.hidden=false;
      if(otpCodeInput){otpCodeInput.value="";otpCodeInput.focus();}
      showOtpStatus(isEnglish?"A verification code was sent to your phone.":"کد تأیید به شماره شما ارسال شد.");
      startResendTimer(data.resendIn||60);
    }catch(error){
      showOtpStatus(otpErrorMessage(error.code,error.retryAfter),true);
      if(error.code==="resend_cooldown")startResendTimer(error.retryAfter||60);
      else sendOtpBtn.disabled=false;
    }
  });
}
if(verifyOtpBtn && phoneInput && otpCodeInput){
  verifyOtpBtn.addEventListener("click",async()=>{
    const phone=normalizeContactPhone(phoneInput.value),code=otpCodeInput.value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    if(!phone||!/^[0-9]{6}$/.test(code)){showOtpStatus(isEnglish?"Enter the 6-digit code.":"کد شش‌رقمی را وارد کنید.",true);return;}
    verifyOtpBtn.disabled=true;
    try{
      const response=await fetch(API_BASE+"/verify-otp",{method:"POST",headers:{"content-type":"application/json","accept":"application/json"},body:JSON.stringify({phone,code})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.ok)throw Object.assign(new Error("otp_verify_failed"),{code:data.error});
      verifiedPhone=phone;
      verificationToken=data.verificationToken||"";
      if(submitBtn)submitBtn.disabled=false;
      if(verifyGroup)verifyGroup.hidden=true;
      stopResendTimer();
      if(sendOtpBtn){sendOtpBtn.disabled=true;sendOtpBtn.textContent=isEnglish?"Phone verified":"شماره تأیید شد";}
      showOtpStatus(isEnglish?"✓ Your phone number has been verified.":"✓ شمارهٔ شما تأیید شد");
    }catch(error){showOtpStatus(otpErrorMessage(error.code),true);}
    finally{verifyOtpBtn.disabled=false;}
  });
}
if(otpCodeInput){
  otpCodeInput.addEventListener("input",function(){this.value=this.value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^0-9]/g,"").slice(0,6);});
}
if(form && statusBox){
  if(submitBtn)submitBtn.disabled=true;
  form.addEventListener("submit",async function(e){
    e.preventDefault();
    const name=document.getElementById("name").value.trim();
    const phone=normalizeContactPhone(phoneInput?.value);
    const email=document.getElementById("email").value.trim();
    const service=document.getElementById("service").value;
    const message=document.getElementById("message").value.trim();
    if(!name||!phone||!service||!message||verifiedPhone!==phone||!verificationToken){
      statusBox.style.display="block";statusBox.style.background="#fff0f0";statusBox.style.color="#b42318";
      statusBox.textContent=isEnglish?"Complete the required fields and verify your phone number before submitting.":"فیلدهای ضروری را تکمیل و پیش از ارسال، شماره موبایل خود را تأیید کنید.";
      return;
    }
    if(submitBtn)submitBtn.disabled=true;
    statusBox.style.display="block";statusBox.style.background="#f1f5f9";statusBox.style.color="#334155";
    statusBox.textContent=isEnglish?"Saving your consultation request…":"در حال ثبت درخواست مشاوره…";
    try{
      const response=await fetch(API_BASE+"/api/consultations",{method:"POST",headers:{"content-type":"application/json","accept":"application/json"},body:JSON.stringify({name,phone,email,serviceType:service,message,verificationToken})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.ok)throw Object.assign(new Error("consultation_save_failed"),{code:data.error});
      const lines=isEnglish?[
        "New project inquiry — IlianaLift","Request reference: "+data.id,"","Name: "+name,"Verified phone: "+phone,email?"Email: "+email:"","Service: "+service,"Project details: "+message
      ]:[
        "درخواست جدید از سایت ایلیانا لیفت","شناسه درخواست: "+data.id,"","نام: "+name,"شماره تأییدشده: "+phone,email?"ایمیل: "+email:"","خدمت: "+service,"توضیحات: "+message
      ];
      const messageText=lines.filter(Boolean).join("\n");
      verifiedPhone="";verificationToken="";
      showOtpStatus(isEnglish?"✓ Phone verified and consultation request saved.":"✓ شماره تأیید و درخواست مشاوره ثبت شد.");
      if(isEnglish){
        statusBox.style.background="#e9f9ef";statusBox.style.color="#16794c";
        statusBox.textContent="Your consultation request has been saved. Your email application will open with a copy.";
        window.location.href="mailto:info@IlianaLift.ir?subject="+encodeURIComponent("IlianaLift project inquiry")+"&body="+encodeURIComponent(messageText);
      }else{
        statusBox.style.background="#e9f9ef";statusBox.style.color="#16794c";
        statusBox.textContent="درخواست شما ثبت شد؛ نسخه‌ای از پیام در واتساپ آماده ارسال است.";
        const url="https://wa.me/"+WHATSAPP_NUMBER+"?text="+encodeURIComponent(messageText);
        const win=window.open(url,"_blank");if(win)win.opener=null;else window.location.href=url;
      }
    }catch(error){
      statusBox.style.background="#fff0f0";statusBox.style.color="#b42318";
      statusBox.textContent=error.code==="verification_expired"||error.code==="verification_phone_mismatch"?(isEnglish?"Verification expired. Please verify your phone again.":"اعتبار تأیید شماره پایان یافته؛ دوباره شماره را تأیید کنید."):(isEnglish?"We could not save your request. Please try again.":"ثبت درخواست انجام نشد؛ لطفاً دوباره تلاش کنید.");
      if(submitBtn)submitBtn.disabled=false;
    }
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
