/* Hi5 shared PDF access rules: ordinary resources preview page 1; textbooks and Tertiary open fully. */
(function(){
  "use strict";
  function classify(url){
    let path="",name="";
    try{const u=new URL(url,location.href);path=decodeURIComponent(u.pathname).toLowerCase();name=decodeURIComponent(path.split("/").pop()||"");}catch(e){}
    const tertiary=path.includes("/tertiary/");
    const textbook=/(^|\/)textbooks?(\/|$)/i.test(path)||
      /all[- ](?:p\d|senior[- ]?\d+)[- ]textbooks?/i.test(path)||
      /textbook|text book|\bbook\b/i.test(name);
    return {full:tertiary||textbook,download:!textbook};
  }
  document.addEventListener("click",function(event){
    const link=event.target.closest&&event.target.closest("a[href]");
    if(!link||link.hasAttribute("download")||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const href=link.href;
    if(!/\.pdf(?:$|[?#])/i.test(href))return;
    const rule=classify(href);
    event.preventDefault();
    const reader=new URL("/viewer/",location.origin);
    reader.searchParams.set("file",href);
    reader.searchParams.set("name",link.getAttribute("data-title")||link.textContent.trim()||"Learning material");
    reader.searchParams.set("mode",rule.full?"full":"first");
    reader.searchParams.set("download",rule.download?"yes":"no");
    window.open(reader.toString(),"_blank","noopener");
  },true);
})();