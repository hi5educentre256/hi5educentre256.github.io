/* Hi5 PDF navigation: all learning pages use the branded reader. */
(function(){
 "use strict";
 function classify(url,label){
  let path="";
  try{path=decodeURIComponent(new URL(url,location.href).pathname).toLowerCase();}catch(e){}
  const tertiary=path.includes("/tertiary/");
  const lowerLabel=String(label||"").toLowerCase();
  const textbook=!tertiary && (path.split("/").some(part=>part.includes("textbook")||part.includes("text book")) || lowerLabel.includes("textbook") || lowerLabel.includes("text book"));
  return {full:tertiary||textbook,download:!textbook};
 }
 document.addEventListener("click",function(event){
  const el=event.target.closest&&event.target.closest("a[href],button[data-pdf]");
  if(!el||el.hasAttribute("download")||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const url=el.matches("button[data-pdf]")?new URL(el.dataset.pdf,location.href).href:el.href;
  let pathname="";
  try{pathname=new URL(url,location.href).pathname.toLowerCase();}catch(e){}
  if(!pathname.endsWith(".pdf"))return;
  if(el.classList.contains("download")||el.classList.contains("order")||el.getAttribute("aria-label")==="Download")return;
  event.preventDefault();event.stopImmediatePropagation();
  const label=el.dataset.title||(el.closest(".resource-card,article")?.querySelector(".resource-name")?.textContent?.trim())||el.textContent.trim()||"Learning material";
  const rule=classify(url,label),reader=new URL("/viewer/",location.origin);
  reader.searchParams.set("file",url);reader.searchParams.set("name",label);
  reader.searchParams.set("mode",rule.full?"full":"first");reader.searchParams.set("download",rule.download?"yes":"no");
  window.open(reader.toString(),"_blank","noopener");
 },true);
})();