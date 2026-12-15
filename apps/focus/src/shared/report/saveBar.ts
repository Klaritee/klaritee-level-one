/**
 * Shared across every HTML report Klaritee Focus generates. Moved unchanged
 * from craneShoree/report/craneReportDownload.ts.
 */

/**
 * An on-screen "Save" control injected into every HTML artifact. Clicking it
 * saves the document exactly as it looks as an .html file via a[download], so
 * saving never depends on the browser's flaky native "Save as" menu. Hidden
 * when printing so print output is unchanged.
 */
export function saveBar(downloadName: string): string {
  const jsName = JSON.stringify(downloadName);
  return `<div id="jrgSaveBar" role="toolbar" aria-label="Save document">
<button type="button" onclick="jrgSaveDoc()">&#8595; Save document</button>
</div>
<style>#jrgSaveBar{position:fixed;top:14px;right:14px;z-index:2147483647;font-family:Helvetica,Arial,sans-serif}
#jrgSaveBar button{padding:10px 18px;border:0;border-radius:999px;background:#0b1430;color:#f4f0e6;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.45)}
#jrgSaveBar button:hover{background:#16254f}
@media print{#jrgSaveBar{display:none!important}}</style>
<script>function jrgSaveDoc(){var root=document.documentElement.cloneNode(true);var bar=root.querySelector('#jrgSaveBar');if(bar)bar.parentNode.removeChild(bar);var scripts=root.querySelectorAll('script');for(var i=0;i<scripts.length;i++){scripts[i].parentNode.removeChild(scripts[i]);}var html='<!doctype html>\\n'+root.outerHTML;var blob=new Blob([html],{type:'text/html'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download=${jsName};document.body.appendChild(a);a.click();a.parentNode.removeChild(a);setTimeout(function(){URL.revokeObjectURL(url);},1500);}</script>`;
}
