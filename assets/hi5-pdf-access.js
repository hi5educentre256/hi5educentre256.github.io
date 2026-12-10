/* Hi5 PDF navigation: all learning pages use the branded reader. */
(function(){
 "use strict";
 function classify(url,label){
  let path="";
  try{path=decodeURIComponent(new URL(url,location.href).pathname).toLowerCase();}catch(e){}
  const tertiary=path.includes("/tertiary/");
  const textbook=!tertiary&&(/(^|\\/)textbooks?(\\/|$)/i.test(path)||/all[- ](?:p\\d|senior[- ]?\\d+)[- ]textbooks?/i.test(path)||/textbook|text book/i.test(String(label||"").toLowerCase()));
  return {full:tertiary||textbook,download:!textbook};
 }
 function openReader(url,label){
  const rule=classify(url,label),reader=new URL("/viewer/",location.origin);
  reader.searchParams.set("file",url);
  reader.searchParams.set("name",label||"Learning material");
  reader.searchParams.set("mode",rule.full?"full":"first");
  reader.searchParams.set("download",rule.download?"yes":"no");
  window.open(reader.toString(),"_blank","noopener");
 }
 document.addEventListener("click",function(event){
  const el=event.target.closest&&event.target.closest("a[href],button[data-pdf]");
  if(!el||el.hasAttribute("download")||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const url=el.matches("button[data-pdf]")?new URL(el.dataset.pdf,location.href).href:el.href;
  if(!/\\.pdf(?:$|[?#])/i.test(url))return;
  const isDownload=el.classList.contains("download")||el.classList.contains("order")||el.getAttribute("aria-label")==="Download";
  if(isDownload)return;
  event.preventDefault();event.stopImmediatePropagation();
  const label=el.dataset.title||el.closest(".resource-card,article")?.querySelector(".resource-name")?.textContent?.trim()||el.textContent.trim();
  openReader(url,label);
 },true);
 if("serviceWorker" in navigator){navigator.serviceWorker.register("/service-worker.js").catch(function(){});}
})();