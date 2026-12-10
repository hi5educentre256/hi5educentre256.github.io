/* Hi5 PDF navigation: all learning pages use the branded reader. */
(function(){
 "use strict";
 function classify(url,label){
  let path="";
  try{path=decodeURIComponent(new URL(url,location.href).pathname).toLowerCase();}catch(e){}
  const tertiary=path.includes("/tertiary/");
  const lowerLabel=String(label||"").toLowerCase();
  const textbook=!tertiary && (path.split("/").some(part=>part.includes("textbook")||part.includes("text book")) || lowerLabel.includes("textbook") || lowerLabel.includes("text book"));
  return {tertiary,textbook,full:true,download:!textbook&&!tertiary};
 }
 document.addEventListener("click",function(event){
  const el=event.target.closest&&event.target.closest("a[href],button[data-pdf]");
  if(!el||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const url=el.matches("button[data-pdf]")?new URL(el.dataset.pdf,location.href).href:el.href;
  let pathname="";
  try{pathname=new URL(url,location.href).pathname.toLowerCase();}catch(e){}
  if(!pathname.endsWith(".pdf"))return;
  const label=el.dataset.title||(el.closest(".resource-card,article")?.querySelector(".resource-name")?.textContent?.trim())||el.textContent.trim()||"Learning material";
  const rule=classify(url,label);
  if(el.classList.contains("order")||el.getAttribute("aria-label")==="Order")return;
  if(el.hasAttribute("download")||el.classList.contains("download")){
    if(!rule.download){
      event.preventDefault();event.stopImmediatePropagation();
      const message="Hello, I would like to order the textbook: "+label+". I understand the price is UGX 10,000. Please share payment instructions.";
      window.open("https://wa.me/256702234701?text="+encodeURIComponent(message),"_blank","noopener");
    }
    return;
  }
  event.preventDefault();event.stopImmediatePropagation();
  const reader=new URL("/viewer/",location.origin);
  reader.searchParams.set("file",url);reader.searchParams.set("name",label);
  reader.searchParams.set("mode","full");reader.searchParams.set("download",rule.download?"yes":"no");if(rule.tertiary)reader.searchParams.set("order","yes");
  window.open(reader.toString(),"_blank","noopener");
 },true);
})();