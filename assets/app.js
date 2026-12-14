"use strict";
/* 查詢邏輯檔（由 index.html 以 defer 載入，在 assets/data.js 之後執行；
   資料 BANKS／BRANCH_DATA 在 data.js，首屏 HTML/CSS 先繪製不被擋住）。 */
/* 展開 BRANCH_DATA 成 BRANCHES，同時單次掃描建好分行索引 */
var BRANCHES = [], branchKey = [], branchCount = {}, branchByFull = {}, branchesByBank = {};
BRANCH_DATA.forEach(function(pair){
  var code = pair[0];
  var rows = pair[1].split(";"), idxs = [];
  branchesByBank[code] = idxs;
  branchCount[code] = rows.length;
  rows.forEach(function(row){
    var p = row.split("|");
    var b = [code, p[0], p[1], p[2], p[3] || ""];
    idxs.push(BRANCHES.length);
    branchKey.push(code + p[0]);
    branchByFull[code + p[0]] = b;
    BRANCHES.push(b);
  });
});
BRANCH_DATA = null; /* 釋放原始字串，省手機記憶體 */

/* 帳號可能碼數（依銀行代碼）；note 為補充說明。未收錄者以機構類型推估範圍。 */
var ACCT = {
  "004":[12],"005":[12],"006":[13],"007":[11],"008":[12],"009":[14],"011":[14],
  "012":[14],"013":[12],"016":[12],"017":[11],"018":[14],
  "020":[14],"021":[10,14],"022":[8,14],"025":[11],"039":[10,12,14],
  "048":[14],"050":[11],"052":[11,12],"053":[12],"054":[12],
  "072":[14],"075":[14],"076":[10],"081":[12,14],"082":[11],"086":[10],"092":[10],
  "101":[13],"102":[13],"103":[13,14],"104":[12,14],"108":[11,12],
  "114":[13],"115":[11],"118":[14],"119":[13],"120":[13,14],"124":[14],
  "127":[11,14],"130":[14],"132":[13],"146":[14],"147":[10],
  "158":[14],"161":[14],"162":[13],"163":[13,14],"165":[14],
  "178":[14],"188":[14],"204":[14],"215":[14],"216":[14],
  "222":[14],"223":[14],"224":[14],
  "803":[12],"805":[14],"806":[13,14],"807":[14],"808":[13],
  "809":[12,14],"810":[12,14],"812":[14],"816":[14],"822":[12,14],
  "823":[14],"824":[12],"826":[14]
};
var ACCT_NOTE = {
  "700":"存簿：局號 7 碼＋帳號 7 碼；劃撥帳號 8 碼",
  "810":"14 碼以內，依承接業務而異",
  "822":"一般帳戶常見 12 碼，虛擬帳號常為 14 碼",
  "809":"依開戶時期與帳戶類型而異",
  "103":"依新舊系統帳戶而異",
  "823":"後 10 碼可自選，完整帳號共 14 碼",
  "052":"依開戶時期或產品別而異，少數為 14 碼",
  "013":"虛擬／特殊帳戶可能不同，以 App 顯示為準",
  "021":"依帳戶類型而異"
};
/* 簡稱／別名（正規化後比對） */
var ALIAS = {
  "004":["台銀","臺灣銀行","台灣銀行","bot"],
  "005":["土銀","土地銀行","土地","landbank"],
  "006":["合庫","合作金庫","tcb"],
  "007":["一銀","第一銀行","第一","firstbank"],
  "008":["華南","華銀","hncb"],
  "009":["彰銀","彰化","chb"],
  "011":["上海商銀","上海銀行","上海","scsb"],
  "012":["富邦","北富邦","台北富邦","台富邦","fubon"],
  "013":["國泰","國泰世華","cathay"],
  "015":["輸銀","輸出入銀行","中國輸出入"],
  "016":["高銀","高雄銀行"],
  "017":["兆豐","兆豐商銀","mega"],
  "018":["農業金庫","全國農業金庫"],
  "048":["王道","obank","o-bank"],
  "050":["企銀","台灣企銀","中小企銀","台企銀","tbb"],
  "052":["渣打","standardchartered","scb"],
  "053":["台中商銀","台中銀行","中商銀"],
  "054":["京城","京城商銀"],
  "081":["匯豐","滙豐","hsbc"],
  "101":["瑞興"],
  "102":["華泰"],
  "103":["新光","新光銀行","skbank"],
  "104":["台北五信","北市五信","台北市第五信合社"],
  "108":["陽信","sunnybank"],
  "114":["基隆一信","基一信","基隆第一信合社"],
  "115":["基隆二信","基二信","基隆第二信合社","基隆市第二信合社"],
  "118":["板信","板信商銀"],
  "119":["淡一","一信","淡水一信","淡一信","淡水第一信合社"],
  "120":["淡信","淡水信合社","淡水信用合作社","新北淡信","新北市淡水信合社"],
  "124":["宜蘭信合社"],
  "127":["桃園信合社"],
  "130":["新竹一信","竹一信","新竹第一信合社"],
  "132":["新竹三信","竹三信","新竹第三信合社"],
  "146":["台中二信","中二信","台中第二信合社","台中市第二信合社"],
  "147":["三信","三信商銀"],
  "158":["彰化一信","彰一信","彰化第一信合社"],
  "161":["彰化五信","彰五信","彰化第五信合社"],
  "162":["彰化六信","彰六信","彰化第六信合社"],
  "163":["彰化十信","彰十信","彰化第十信合社"],
  "165":["鹿港信合社","鹿港信用合作社","彰化縣鹿港信合社"],
  "178":["嘉義三信","嘉三信","嘉義第三信合社","嘉義市第三信合社"],
  "188":["台南三信","南三信","台南第三信合社"],
  "204":["高雄三信","高三信","高雄第三信合社","高雄市第三信合社"],
  "215":["花蓮一信","花一信","花蓮第一信合社"],
  "216":["花蓮二信","花二信","花蓮第二信合社"],
  "222":["澎湖一信","澎一信","澎湖第一信合社","澎湖縣第一信合社"],
  "223":["澎湖二信","澎二信","澎湖第二信合社"],
  "224":["金門信合社","金門信用合作社","金門縣信合社"],
  "700":["郵局","中華郵政","郵政","post"],
  "803":["聯邦","聯邦銀行","ubot"],
  "805":["遠東","遠銀","遠東商銀","feib"],
  "806":["元大","元大銀行","yuanta"],
  "807":["永豐","永豐銀行","sinopac"],
  "808":["玉山","玉山銀行","esun","e.sun"],
  "809":["凱基","凱基銀行","kgi"],
  "810":["星展","星展銀行","dbs"],
  "812":["台新","台新銀行","taishin"],
  "816":["安泰","安泰銀行","entie"],
  "822":["中信","中國信託","ctbc"],
  "823":["將來","將來銀行","nextbank","next"],
  "824":["連線","連線銀行","linebank","line bank","line"],
  "826":["樂天","樂天銀行","rakuten"]
};

/* 舊銀行別名：已合併／更名／業務轉移的舊名（與舊 3 碼代碼）導向現行存續銀行，
   結果上方會顯示 note 標示已合併／更名。codes 順序即多家承接時的顯示順序。
   來源：金管會銀行局金融整併及併購案件、金融業務統計輯要（改制／併購紀錄）。 */
var OLD_BANKS = [
  {label:"中央信託局", names:["中央信託局","中信局"], codes:["004"], oldCode:"001", note:"已於 2007 年併入臺灣銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"中國農民銀行", names:["中國農民銀行","農民銀行"], codes:["006"], oldCode:"002", note:"已於 2006 年併入合作金庫商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"台灣省合作金庫", names:["台灣省合作金庫","省合庫"], codes:["006"], note:"已改制更名為合作金庫商業銀行，以下顯示現行分行與代碼。"},
  {label:"日盛銀行", names:["日盛","日盛銀行","日盛國際商業銀行","寶島","寶島銀行","寶島商業銀行"], codes:["012"], oldCode:"815", note:"已於 2023 年併入台北富邦商業銀行（寶島銀行為日盛原名），以下顯示存續銀行的分行與代碼。"},
  {label:"台北銀行／富邦銀行", names:["台北銀行","台北市銀行","富邦銀行","富邦商業銀行"], codes:["012"], oldCode:"813", note:"台北銀行與富邦銀行已於 2005 年合併為台北富邦商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"世華銀行", names:["世華","世華銀行","世華商銀","世華聯合商業銀行"], codes:["013"], note:"已於 2003 年與國泰銀行合併為國泰世華商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"國泰銀行", names:["國泰銀行","國泰商業銀行","匯通","匯通銀行","匯通商業銀行"], codes:["013"], oldCode:"827", note:"已於 2003 年與世華銀行合併為國泰世華商業銀行（匯通銀行為國泰銀行原名），以下顯示存續銀行的分行與代碼。"},
  {label:"第七商業銀行", names:["第七銀行","第七商銀","第七商業銀行","台中七信","台中市第七信用合作社"], codes:["013"], oldCode:"151", note:"已於 2007 年併入國泰世華商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"中聯信託", names:["中聯信託","中聯信託投資公司"], codes:["013"], note:"全部營業及資產負債已於 2007 年概括讓與國泰世華商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"高雄市銀行", names:["高雄市銀行"], codes:["016"], note:"已更名為高雄銀行，以下顯示現行分行與代碼。"},
  {label:"交通銀行", names:["交通","交通銀行"], codes:["017","381"], oldCode:"003", oldCodeCodes:["017"], note:"台灣的交通銀行已於 2006 年與中國國際商業銀行合併為兆豐國際商業銀行；大陸商交通銀行台北分行是另一家現存機構（代碼 381），與台灣原交通銀行無關，請依帳戶所屬選擇。"},
  {label:"中國國際商業銀行", names:["中國國際商業銀行","中國國際商銀","中國商銀"], codes:["017"], note:"已於 2006 年與交通銀行合併並更名為兆豐國際商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"花旗銀行", names:["花旗","花旗銀行","花旗台灣","花旗台灣商業銀行","citi","citibank"], codes:["810","021"], note:"消費金融業務已於 2023 年轉由星展（台灣）商業銀行承接，花旗（台灣）目前僅保留企業金融。個人帳戶請選星展，企業金融請選花旗（台灣）。"},
  {label:"華僑銀行", names:["華僑","華僑銀行","華僑商銀","華僑商業銀行"], codes:["810","021"], oldCode:"010", note:"已於 2007 年併入花旗（台灣）商業銀行，其消費金融業務後於 2023 年轉由星展承接。個人帳戶請選星展，企業金融請選花旗（台灣）。"},
  {label:"澳盛銀行", names:["澳盛","澳盛銀行","澳盛台灣","澳盛台灣商業銀行","anz"], codes:["810","039"], note:"消費金融業務已於 2017 年轉由星展（台灣）商業銀行承接，澳盛銀行台北分行目前以企業金融為主。個人帳戶請選星展，企業金融請選澳盛。"},
  {label:"荷蘭銀行", names:["荷蘭","荷蘭銀行","abn","abnamro"], codes:["810","039"], note:"在台資產、負債與營業已於 2010 年由澳盛銀行承受，其消費金融業務後於 2017 年轉由星展承接。個人帳戶請選星展，企業金融請選澳盛。"},
  {label:"台東區中小企業銀行", names:["台東企銀","東企","台東區中小企業銀行","台東中小企銀","台東區中小企銀"], codes:["810","039"], oldCode:"057", note:"已於 2007 年併入荷蘭銀行，後經澳盛銀行承接，消費金融業務於 2017 年轉由星展承接。個人帳戶請選星展，企業金融請選澳盛。"},
  {label:"台灣工業銀行", names:["台灣工業銀行","台灣工銀","工業銀行"], codes:["048"], note:"已於 2017 年改制並更名為王道商業銀行，以下顯示現行分行與代碼。"},
  {label:"新竹國際商業銀行", names:["新竹商銀","新竹國際商業銀行","新竹區中小企業銀行","新竹中小企銀"], codes:["052"], note:"已於 2007 年更名為渣打國際商業銀行，以下顯示現行分行與代碼。"},
  {label:"美國運通銀行", names:["運通","美國運通","美國運通銀行","運通銀行"], codes:["052"], note:"台灣業務已於 2008 年併入渣打國際商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"亞洲信託", names:["亞洲信託","亞洲信託投資公司"], codes:["052"], note:"已於 2008 年併入渣打國際商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"台中區中小企業銀行", names:["台中區中小企業銀行","台中中小企銀","台中區中小企銀"], codes:["053"], note:"已改制更名為台中商業銀行，以下顯示現行分行與代碼。"},
  {label:"台南區中小企業銀行", names:["台南區中小企業銀行","台南中小企銀","台南區中小企銀"], codes:["054"], note:"已於 2006 年改制更名為京城商業銀行，以下顯示現行分行與代碼。"},
  {label:"中華商業銀行", names:["中華商銀","中華銀行","中華商業銀行"], codes:["081"], oldCode:"804", note:"資產、負債與營業已於 2008 年由匯豐（台灣）商業銀行概括承受，以下顯示承接銀行的分行與代碼。"},
  {label:"台北市第一信用合作社", names:["台北一信","台北市一信","台北市第一信用合作社","稻江","稻江銀行","稻江商業銀行","大台北銀行","大台北商業銀行"], codes:["101"], note:"歷經改制更名，現為瑞興商業銀行，以下顯示現行分行與代碼。"},
  {label:"台北市第二信用合作社", names:["台北二信","台北市二信","台北市第二信用合作社"], codes:["102"], note:"已改制更名為華泰商業銀行，以下顯示現行分行與代碼。"},
  {label:"誠泰銀行", names:["誠泰","誠泰銀行","誠泰商業銀行","台北三信","台北市第三信用合作社"], codes:["103"], note:"已於 2005 年與臺灣新光商業銀行合併並更名為臺灣新光商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"聯信銀行", names:["聯信","聯信銀行","聯信商業銀行","台中六信","台中市第六信用合作社","屏東一信","屏東縣第一信用合作社"], codes:["103"], note:"更名為臺灣新光商業銀行後，已於 2005 年與誠泰銀行合併為臺灣新光商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"陽明山信用合作社", names:["陽明山信用合作社"], codes:["108"], note:"已改制更名為陽信商業銀行，以下顯示現行分行與代碼。"},
  {label:"高新銀行", names:["高新","高新銀行","高新商業銀行","高雄一信","高雄市第一信用合作社"], codes:["108"], note:"已於 2005 年併入陽信商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"板橋信用合作社", names:["板橋信用合作社"], codes:["118"], note:"已改制更名為板信商業銀行，以下顯示現行分行與代碼。"},
  {label:"嘉義市第一信用合作社", names:["嘉義一信","嘉義市第一信用合作社"], codes:["118"], note:"已於 2005 年併入板信商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"台中市第三信用合作社", names:["台中三信","台中市第三信用合作社"], codes:["147"], note:"已改制更名為三信商業銀行，以下顯示現行分行與代碼。"},
  {label:"豐原信用合作社", names:["豐原信用合作社"], codes:["147"], note:"已於 2006 年併入三信商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"中興銀行", names:["中興銀行","中興商銀","中興商業銀行"], codes:["803"], oldCode:"811", note:"已於 2005 年併入聯邦商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"慶豐銀行", names:["慶豐","慶豐銀行","慶豐商銀","慶豐商業銀行"], codes:["806","805"], oldCode:"825", note:"分行業務已於 2010 年由元大商業銀行與遠東國際商業銀行分別承接，請依原分行選擇承接銀行。"},
  {label:"大眾銀行", names:["大眾","大眾銀行","大眾商銀","大眾商業銀行","高雄二信","高雄市第二信用合作社"], codes:["806"], oldCode:"814", note:"已於 2018 年併入元大商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"復華銀行", names:["復華","復華銀行","復華商銀","復華商業銀行","亞太","亞太銀行","亞太商業銀行"], codes:["806"], note:"已更名為元大商業銀行（亞太銀行為復華原名），以下顯示現行分行與代碼。"},
  {label:"台南市第六／第七信用合作社", names:["台南六信","台南市第六信用合作社","台南七信","台南市第七信用合作社"], codes:["806"], note:"已併入元大商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"建華銀行", names:["建華","建華銀行","建華商銀","建華商業銀行","華信","華信銀行","華信商業銀行"], codes:["807"], note:"已於 2006 年與台北國際商業銀行合併並更名為永豐商業銀行（華信銀行為建華原名），以下顯示存續銀行的分行與代碼。"},
  {label:"台北國際商業銀行", names:["北商銀","台北國際商銀","台北國際商業銀行","台北區中小企業銀行","台北區中小企銀"], codes:["807"], oldCode:"051", note:"已於 2006 年與建華銀行合併為永豐商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"高雄區中小企業銀行", names:["高雄中小企銀","高雄區中小企銀","高雄區中小企業銀行"], codes:["808"], oldCode:"055", note:"全部營業及資產負債已於 2004 年概括讓與玉山商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"竹南信用合作社", names:["竹南信用合作社"], codes:["808"], note:"已於 2011 年併入玉山商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"嘉義市第四信用合作社", names:["嘉義四信","嘉義市第四信用合作社"], codes:["808"], note:"已於 2012 年概括讓與玉山商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"萬泰銀行", names:["萬泰","萬泰銀行","萬泰商銀","萬泰商業銀行"], codes:["809"], note:"已於 2015 年更名為凱基商業銀行，以下顯示現行分行與代碼。"},
  {label:"中華開發工業銀行", names:["開發工銀","中華開發銀行","中華開發工業銀行"], codes:["809"], oldCode:"040", note:"金融業務已於 2015 年讓與凱基商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"寶華銀行", names:["寶華","寶華銀行","寶華商銀","寶華商業銀行","泛亞","泛亞銀行","泛亞商銀","泛亞商業銀行"], codes:["810"], note:"資產、負債與營業已於 2008 年由星展（台灣）商業銀行概括承受（泛亞銀行為寶華原名），以下顯示承接銀行的分行與代碼。"},
  {label:"大安銀行", names:["大安銀行","大安商銀","大安商業銀行"], codes:["812"], oldCode:"802", note:"已於 2002 年併入台新國際商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"新竹第十信用合作社", names:["新竹十信","新竹第十信用合作社"], codes:["812"], note:"已於 2004 年概括讓與台新國際商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"台南市第一信用合作社", names:["台南一信","台南市第一信用合作社"], codes:["812"], note:"已於 1998 年概括讓與台新國際商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"台北市第七信用合作社", names:["台北七信","台北市第七信用合作社"], codes:["816"], note:"已於 1998 年概括讓與安泰商業銀行，以下顯示承接銀行的分行與代碼。"},
  {label:"萬通銀行", names:["萬通","萬通銀行","萬通商銀","萬通商業銀行"], codes:["822"], oldCode:"801", note:"已於 2003 年併入中國信託商業銀行，以下顯示存續銀行的分行與代碼。"},
  {label:"花蓮區中小企業銀行", names:["花蓮中小企銀","花蓮區中小企銀","花蓮區中小企業銀行"], codes:["822"], oldCode:"056", note:"全部營業及資產負債已於 2007 年由中國信託商業銀行概括承受，以下顯示承接銀行的分行與代碼。"},
  {label:"鳳山信用合作社", names:["鳳山信用合作社","高雄縣鳳山信用合作社"], codes:["822"], note:"已於 2004 年概括讓與中國信託商業銀行，以下顯示承接銀行的分行與代碼。"}
];

/* 簡體字對照：打簡體（银行、农会、邮局）也查得到。只收簡體專用字，
   不收「里、后、干」等繁簡同形但意義不同的字，避免誤轉。 */
var SIMP = {"银":"銀","农":"農","国":"國","华":"華","远":"遠","联":"聯","阳":"陽","汇":"匯","储":"儲","贷":"貸","币":"幣","邮":"郵","镇":"鎮","乡":"鄉","区":"區","县":"縣","湾":"灣","丰":"豐","乐":"樂","东":"東","门":"門","桥":"橋","园":"園","凤":"鳳","龙":"龍","龟":"龜","岭":"嶺","岗":"崗","庄":"莊","庙":"廟","广":"廣","庆":"慶","义":"義","兴":"興","荣":"榮","万":"萬","寿":"壽","盐":"鹽","铁":"鐵","钢":"鋼","铝":"鋁","铜":"銅","铅":"鉛","锡":"錫","锌":"鋅","镍":"鎳","铬":"鉻","锰":"錳","硅":"矽","氢":"氫","钙":"鈣","镁":"鎂","钠":"鈉","钾":"鉀","钡":"鋇","锶":"鍶","锂":"鋰",
"这":"這","为":"為","与":"與","于":"於","从":"從","时":"時","过":"過","还":"還","进":"進","运":"運","达":"達","选":"選","适":"適","逻":"邏","邻":"鄰","郑":"鄭","邓":"鄧","钟":"鐘","钱":"錢","锋":"鋒","锐":"銳","锦":"錦","键":"鍵","锻":"鍛","镀":"鍍","镜":"鏡","镰":"鐮","镶":"鑲",
"长":"長","张":"張","问":"問","间":"間","闻":"聞","阅":"閱","阁":"閣","马":"馬","冯":"馮","驿":"驛","驱":"驅","驻":"駐","驾":"駕","验":"驗","骑":"騎","鱼":"魚","鲁":"魯","鲜":"鮮","鲸":"鯨","鳄":"鱷","鸟":"鳥","鸡":"雞","鸭":"鴨","鹅":"鵝","鹰":"鷹","鹤":"鶴","鹭":"鷺","鸾":"鸞",
"车":"車","轩":"軒","转":"轉","轮":"輪","轻":"輕","载":"載","辆":"輛","辉":"輝","输":"輸","辖":"轄","页":"頁","顶":"頂","项":"項","顺":"順","须":"鬚","顽":"頑","顾":"顧","顿":"頓","颁":"頒","预":"預","领":"領","颇":"頗","颈":"頸","频":"頻","颖":"穎","颗":"顆","题":"題","颜":"顏","额":"額","颠":"顛","颤":"顫",
"风":"風","飞":"飛","饭":"飯","饮":"飲","饰":"飾","饱":"飽","饲":"飼","饵":"餌","饶":"饒","饺":"餃","饼":"餅","饿":"餓","馄":"餛","馅":"餡","馆":"館","馈":"饋","馋":"饞","馍":"饃","馏":"餾","馒":"饅",
"岛":"島","屿":"嶼","峡":"峽","滩":"灘","坝":"壩","沟":"溝","涧":"澗","湿":"濕","涨":"漲","涝":"澇","渍":"漬","学":"學","图":"圖","医":"醫","诊":"診","药":"藥","兑":"兌","将":"將","来":"來","连":"連","线":"線","莲":"蓮","沪":"滬","苏":"蘇","闽":"閩","粤":"粵","琼":"瓊","陕":"陝","宁":"寧","辽":"遼","云":"雲","贵":"貴","肃":"肅","内":"內",
"历":"歷","厉":"厲","压":"壓","厌":"厭","厦":"廈","厅":"廳","厂":"廠","庞":"龐","废":"廢","庐":"廬",
"书":"書","买":"買","乱":"亂","争":"爭","亏":"虧","亚":"亞","产":"產","亲":"親","亿":"億","仅":"僅","仓":"倉","价":"價","众":"眾","优":"優","会":"會","伞":"傘","伟":"偉","传":"傳","伤":"傷","伦":"倫","伪":"偽","体":"體","协":"協","单":"單","卖":"賣","卢":"盧","卫":"衛","却":"卻","厕":"廁","厢":"廂","厨":"廚","参":"參","双":"雙","发":"發","变":"變","叶":"葉","号":"號","叹":"嘆","听":"聽","启":"啟","吴":"吳","员":"員","呛":"嗆","呜":"嗚","吨":"噸","吓":"嚇","吕":"呂","吗":"嗎","呐":"吶","呕":"嘔","呗":"唄",
"绿":"綠","兰":"蘭","观":"觀","杨":"楊","芦":"蘆","坜":"壢","浓":"濃","树":"樹","弥":"彌","头":"頭","营":"營","归":"歸","关":"關","脚":"腳","麦":"麥","势":"勢","坛":"壇","爱":"愛","锣":"鑼","狮":"獅","栖":"棲","乌":"烏","雾":"霧","宝":"寶","横":"橫","莺":"鶯","贡":"貢","罗":"羅","壮":"壯","围":"圍","结":"結","复":"復","滨":"濱","恒":"恆","峦":"巒","边":"邊","满":"滿","玛":"瑪"};
var SIMP_RE = new RegExp("["+Object.keys(SIMP).join("")+"]","g");
/* 需要轉換/移除的字元；完全沒有時 norm 直接回傳原字串（建索引時快很多） */
var NORM_SPECIAL = new RegExp("[０-９Ａ-Ｚａ-ｚA-Za-z臺滙巿\\s\\-_()（）〈〉·・,，.。/\\\\"+Object.keys(SIMP).join("")+"]");

function norm(s){
  if(!s) return "";
  s = String(s);
  if(!NORM_SPECIAL.test(s)) return s;
  s = s.replace(/[０-９Ａ-Ｚａ-ｚ]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0);});
  return s.toLowerCase().replace(/臺/g,"台").replace(/滙/g,"匯").replace(/巿/g,"市")
    .replace(SIMP_RE,function(c){ return SIMP[c]||c; })
    .replace(/[\s　\-_()（）〈〉·・,，.。/\\]/g,"");
}
function shortName(name){
  return name.replace(/(股份有限公司|商業銀行|銀行|信用合作社|儲蓄銀行)$/,"");
}

/* 打錯字容錯：同音／近音／形近字互換、相鄰兩字打反只算半個錯（例：國太→國泰、
   玉刪→玉山、士銀→土銀、ctcb→ctbc），其餘換字、漏字、多字各算一個錯。
   容錯只在完全查不到時啟動，不影響精確查詢的結果與排序。 */
var SIMILAR_GROUPS = [
 "和合河荷禾","新欣心信馨鑫","泰太態","山刪三衫杉","豐風峰鋒瘋","玉裕育郁","玉王主",
 "國郭","華花化畫話","彰章張障","庫褲酷","郵由油遊尤","局菊橘","農濃儂","會惠慧繪匯",
 "漁魚愉娛","區驅軀","鄉香湘想響","鎮震振陣","敦蹲噸","北背貝備","平坪瓶萍評",
 "松宋頌送","江將姜疆","慶罄磬","南男楠難","路陸露錄鹿","中忠鐘終","託拖托脫",
 "富付副傅賦復","邦幫綁","永勇泳詠用","凱楷愷","基機雞績跡","星興型形","展斬嶄",
 "安鞍氨","土士杜肚","日目木","末未","大太天犬","人入八仁","己已巳","候侯",
 "世市事士視勢","作做座坐","金今斤津禁","第地弟帝遞","兆照趙召","遠園員圓元原源緣",
 "東冬董凍","聯連蓮憐廉","來萊賴","線現憲獻縣","樂勒","道到倒稻島","瑞睿蕊",
 "光廣逛","陽洋楊揚羊","板版辦半伴","淡蛋彈旦","水誰睡稅","宜移儀疑遺","蘭藍籃欄攔",
 "桃逃陶萄","竹築祝","港崗鋼剛綱","嘉加家佳夾","義意益異藝議譯","澎彭膨棚","湖胡糊壺蝴",
 "門們悶","隆龍籠聾","渣查察茶插","打大達答","京經精晶驚","城成程承誠乘","高膏糕羔",
 "雄熊","上尚賞","海害孩","儲除廚櫥","蓄序緒敘畜","輸書舒疏蔬","出初楚礎",
 "業葉夜頁液","社舍設射涉攝","分芬紛氛份","行航杭型形","總綜宗蹤","營迎贏盈螢",
 "部不步布佈","街接皆階","巷向象像項","段斷鍛","號好耗浩","樓流留劉榴",
 "正政證症","民明名銘鳴","生聲升勝聖盛","權全泉拳","建健劍件見鍵","愛礙艾",
 "孝效校笑肖","母畝牡","林淋臨霖","投頭偷透","內那納","柵冊策測側","景警井頸",
 "美每妹眉媒","萬慢漫曼蔓","同桐銅童筒","西希溪息稀","小曉筱","舊就救究舅",
 "長常場腸嘗","春蠢椿","夏下嚇","秋邱丘","福服幅浮符","壽受授售獸","喜洗璽",
 "康慷糠","寧凝檸擰","靜淨境鏡敬競","昌倡唱暢","旺忘望妄","發法髮罰",
 "橋僑喬蕎","樑梁良涼糧量","工公功攻恭宮","灣彎玩晚碗","碼馬瑪螞","車扯徹",
 "站戰佔綻","醫依衣伊一","院願怨媛","學雪血靴","文聞紋蚊","圖徒塗途屠",
 "館管關觀官冠","寺似四嗣","廟妙秒苗描","濱賓彬斌","邊編鞭扁便","頂鼎訂定",
 "畔叛判盼","溫瘟","泉權全","峽夾狹","島倒禱搗","嶼與語雨羽","灘攤坦嘆",
 "壩爸罷霸","溝勾鉤購構","澗間簡檢","濕十石時實","澳奧傲懊","洲州週周舟",
 "溪西希","潭談彈壇","淵冤鴛","澤則責擇","潤閏","漲帳丈仗障","澇勞老姥","漬字自資",
 "鄰林淋臨","鄭正政","鄧登燈等","鐘中忠終","錢前淺籤","鋒豐風峰","銳瑞睿","錦今金",
 "鍵建健","鍛段斷","鍍度渡肚","鏡靜淨境","歷力立利麗","厲力歷","壓鴨押","厭燕驗",
 "廈下夏","廳聽停亭","廠場長常","龐旁螃","廢費肺沸","廬盧蘆爐","滬戶護互","蘇酥俗",
 "閩民明","粵越閱悅","瓊窮","陝閃","遼聊療寥","雲運韻暈","貴桂跪櫃","肅宿訴素",
 "兌對隊","眾衆"
];
var similarOf = {};
SIMILAR_GROUPS.forEach(function(g, gi){
  for(var i=0;i<g.length;i++){
    var c = g[i];
    (similarOf[c] = similarOf[c] || []).push(gi);
  }
});
function charCost(a,b){
  if(a === b) return 0;
  var ga = similarOf[a], gb = similarOf[b];
  if(ga && gb){
    for(var i=0;i<ga.length;i++) if(gb.indexOf(ga[i]) >= 0) return 0.5;
  }
  return 1;
}
/* 加權編輯距離（含相鄰兩字打反）；超過 cap 時回傳 cap+1 提前結束。
   三列暫存陣列重複使用（editDist 不會遞迴呼叫自己），容錯掃描時不逐筆配置新陣列 */
var edRows = [[], [], []];
function editDist(a,b,cap){
  var la = a.length, lb = b.length;
  if(Math.abs(la-lb) > cap) return cap+1;
  var prev2 = edRows[0], prev = edRows[1], cur = edRows[2], i, j;
  for(j=0;j<=lb;j++) prev[j] = j;
  for(i=1;i<=la;i++){
    cur[0] = i;
    var rowMin = cur[0];
    for(j=1;j<=lb;j++){
      var v = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1]+charCost(a[i-1],b[j-1]));
      if(i>1 && j>1 && a[i-1] === b[j-2] && a[i-2] === b[j-1])
        v = Math.min(v, prev2[j-2]+0.5);
      cur[j] = v;
      if(v < rowMin) rowMin = v;
    }
    if(rowMin > cap) return cap+1;
    var tmp = prev2; prev2 = prev; prev = cur; cur = tmp;
  }
  return prev[lb];
}
/* 容錯門檻：字數越少越嚴，避免短查詢亂猜（例：隨便銀行不會亂配一家） */
function fuzzyCap(len){
  if(len <= 2) return 1;
  if(len <= 4) return 1.5;
  if(len <= 8) return 2;
  return 3;
}

/* 預建索引（branchCount／branchByFull／branchesByBank 已在展開資料時建好） */
var bankCodes = Object.keys(BANKS).sort();
/* 指定幾家銀行底下的全部分行索引（限定範圍掃描時用，不掃全部近五千筆） */
function scopedIdxs(codes){
  var idxs = [];
  codes.forEach(function(c){ (branchesByBank[c]||[]).forEach(function(i){ idxs.push(i); }); });
  return idxs;
}
/* 分行正規化名稱／地址／總行比對用名稱：第一次需要時才建（延遲載入），
   開啟頁面時不先掃近五千筆，手機開啟更快；建好後快取重用，不再重算。 */
var branchNormFull = null, branchNormName = null, branchNormCore = null;
var branchNormAddr = null, branchCleanName = null, branchCleanNoAdmin = null, bankCleanName = null;
function ensureBranchNorm(){
  if(branchNormFull) return;
  branchNormFull = new Array(BRANCHES.length);
  branchNormName = new Array(BRANCHES.length);
  branchNormCore = new Array(BRANCHES.length);
  for(var i=0;i<BRANCHES.length;i++){
    var raw = BRANCHES[i][2];
    branchNormFull[i] = norm(raw);
    branchNormName[i] = raw.indexOf("(") >= 0 ? norm(raw.replace(/\(.*?\)/g,"")) : branchNormFull[i];
    branchNormCore[i] = branchNormName[i].replace(/(分行|分社|支行)$/,"");
  }
}
function ensureBranchAddr(){
  if(branchNormAddr) return;
  branchNormAddr = BRANCHES.map(function(b){ return norm(b[3]); });
}
function ensureHeadNames(){
  if(branchCleanName) return;
  branchCleanName = BRANCHES.map(function(b, i){
    if(branchNormFull && b[2].indexOf("(") < 0 && !/信用部$/.test(b[2])) return branchNormFull[i];
    return norm(b[2].replace(/\(.*?\)/g,"").replace(/信用部$/,""));
  });
  branchCleanNoAdmin = branchCleanName.map(function(t){ return t.replace(/(地區|區|鄉|鎮|市)(農會|漁會)$/,"$2"); });
  bankCleanName = {};
  bankCodes.forEach(function(code){
    bankCleanName[code] = norm((BANKS[code]||"").replace(/\(.*?\)/g,"").replace(/信用部$/,""));
  });
}
/* 舊銀行名的正規化名稱預建，避免每次查詢重算 */
var oldNormNames = OLD_BANKS.map(function(e){ return e.names.map(norm); });
var oldNormAlt = oldNormNames.map(function(ns){
  return ns.map(function(t){ return t.replace(/信用合作社/g,"信合社"); });
});
var bankSearchText = {};
bankCodes.forEach(function(code){
  var name = BANKS[code];
  var parts = [norm(name), norm(shortName(name))];
  /* 去掉「(農金資訊所屬會員)」等括號附註與尾端「信用部」，讓全名可完全命中
     （例：三芝區農會、新竹市農會） */
  var clean = norm(name.replace(/\(.*?\)/g,"").replace(/信用部$/,""));
  if(clean) parts.push(clean);
  /* 農漁會可省略行政區劃查詢：三芝區農會→三芝農會、埔里鎮農會→埔里農會、
     礁溪鄉農會→礁溪農會、宜蘭市農會→宜蘭農會、中和地區農會→中和農會、
     桃園區漁會→桃園漁會；冠縣市者再去冠：高雄市高雄地區農會→高雄農會、
     宜蘭縣蘇澳區漁會→蘇澳漁會（去冠後地名至少 2 字，避免只剩「農會」） */
  if(/(農會|漁會)$/.test(clean)){
    var noAdmin = clean.replace(/(地區|區|鄉|鎮|市)(農會|漁會)$/,"$2");
    if(noAdmin !== clean) parts.push(noAdmin);
    var noPrefix = noAdmin.replace(/^.{2,3}[市縣]/,"");
    if(noPrefix !== noAdmin && /^.{2,}(農會|漁會)$/.test(noPrefix)) parts.push(noPrefix);
  }
  /* 信用合作社也接受「信合社」寫法（例：新北市淡水信合社） */
  if(name.indexOf("信用合作社") >= 0) parts.push(norm(name.replace("信用合作社","信合社")));
  (ALIAS[code]||[]).forEach(function(a){ parts.push(norm(a)); });
  bankSearchText[code] = parts;
});

function acctInfo(code, branchCode){
  var name = BANKS[code] || "";
  if(code === "700"){
    if(branchCode === "0010") return {lens:[8], label:"8 碼", note:"郵政劃撥帳號"};
    if(branchCode === "0021") return {lens:[14], label:"14 碼", note:"局號 7 碼＋帳號 7 碼"};
    return {lens:[14,8], label:"存簿14／劃撥8", note:ACCT_NOTE["700"]};
  }
  if(ACCT[code]){
    var lens = ACCT[code];
    return {lens:lens, label:lens.join(" 或 ")+" 碼", note:ACCT_NOTE[code]||""};
  }
  if(/農會|漁會/.test(name)) return {lens:[14,13], label:"多為 14 碼（少數 13 碼）", note:"農漁會帳號多為 14 碼，少數為 13 碼", agri:true};
  if(/信用合作社|信合社/.test(name)) return {lens:[], label:"11–14 碼", note:"依各信合社而異，以存摺為準"};
  if(code === "015") return {lens:[], label:"依帳戶而異", note:"專業銀行，帳號碼數請洽該行"};
  return {lens:[], label:"依帳戶而異", note:"未收錄常見碼數，台灣帳號常見 10–14 碼，以存摺／App 為準"};
}

/* 舊銀行名比對：完全命中舊名、打舊名開頭（例：日盛銀）或舊 3 碼代碼（例：815）時命中；
   信合社寫法與信用合作社互通。回傳命中的 OLD_BANKS 項目 */
function matchOldBanks(qRaw){
  var q = norm(qRaw);
  if(!q) return [];
  var qq = q.replace(/信合社/g, "信用合作社");
  var out = [];
  OLD_BANKS.forEach(function(e, ei){
    var hit = false;
    if(e.oldCode && q === e.oldCode){
      /* 舊代碼指向明確時只導向該存續銀行（如 003 只導向兆豐，不含大陸商交通銀行） */
      if(e.oldCodeCodes) out.push({label:e.label, names:e.names, codes:e.oldCodeCodes, note:e.note});
      else out.push(e);
      return;
    }
    if(!/^\d+$/.test(q)){
      for(var i=0;i<e.names.length;i++){
        var t = oldNormNames[ei][i];
        if(t === qq || (t.length >= 2 && qq.indexOf(t) === 0)
           || (qq.length >= 3 && t.indexOf(qq) === 0 && t.length - qq.length <= 2)){ hit = true; break; }
      }
    }
    if(hit) out.push(e);
  });
  return out;
}

/* 銀行比對：回傳 [{code,score}] 已排序 */
function matchBanks(qRaw, oldMatches){
  var q = norm(qRaw);
  if(!q) return null; /* 未輸入 */
  var digits = q.replace(/\D/g,"");
  var isDigits = /^\d+$/.test(q);
  var out = [];
  /* 查詢端也省略行政區劃：打「蘇澳區農會」「桃園市農會」也能找到登記為
     「蘇澳地區農會」「桃園區農會」的機構；但完全命中官方全名者（100 分）
     優先於省略後命中者（95 分），例：打「東勢區農會」只出東勢區農會，
     不會混入東勢鄉農會；打「東勢農會」則兩家都列出供挑選 */
  var qAlt = q.replace(/(地區|區|鄉|鎮|市)(農會|漁會)/g,"$2");
  var qVars = qAlt !== q ? [q, qAlt] : [q];
  bankCodes.forEach(function(code){
    var score = -1;
    if(isDigits){
      if(q.length <= 3){
        var padded = ("00"+q).slice(-3);
        if(code === padded) score = 100;
        else if(code.indexOf(q) === 0) score = 60;
      } else if(q.length === 7){
        if(code === q.slice(0,3)) score = 100;
      } else if(code === q.slice(0,3)){
        score = 50;
      }
    } else {
      var texts = bankSearchText[code];
      for(var i=0;i<texts.length;i++){
        var t = texts[i];
        for(var j=0;j<qVars.length;j++){
          var qv = qVars[j], alt = j > 0;
          if(t === qv) score = Math.max(score, alt ? 95 : 100);
          else if(t.indexOf(qv) === 0) score = Math.max(score, 80);
          else if(t.indexOf(qv) >= 0) score = Math.max(score, 60);
          else if(qv.indexOf(t) >= 0 && t.length >= 2) score = Math.max(score, 55);
        }
      }
      if(digits.length === 3 && code === digits) score = Math.max(score, 90);
    }
    if(score >= 0) out.push({code:code, score:score});
  });
  /* 舊銀行名／舊代碼導向存續銀行：99 分，僅次於現行名稱完全命中；
     多家承接（如慶豐、花旗消金）同分並列，讓使用者挑選 */
  (oldMatches || matchOldBanks(qRaw)).forEach(function(e){
    e.codes.forEach(function(code){
      var found = null;
      out.forEach(function(m){ if(m.code === code) found = m; });
      if(found) found.score = Math.max(found.score, 99);
      else out.push({code:code, score:99});
    });
  });
  out.sort(function(a,b){ return b.score-a.score || (a.code<b.code?-1:1); });
  /* 簡稱／代碼完全命中（100 分）或省略行政區劃後完全命中（95 分）時，
     只保留同分的銀行，避免同名片段的其他機構混入
     （例：桃園市農會只出桃園區農會，不混入桃園信用合作社） */
  if(out.length && out[0].score >= 95){
    var top = out[0].score;
    out = out.filter(function(m){ return m.score === top; });
  }
  return out;
}

/* 銀行欄容錯：現行名稱／簡稱／舊銀行名都比對，取每家最小距離。
   查詢變體：省略行政區劃（蘇澳區魚會→蘇澳魚會）、去掉銀行尾綴
   （忠信銀→忠信、國太銀→國太）。舊名候選加 0.25 罰分，現行名稱優先。 */
function fuzzyBanks(qRaw){
  var q = norm(qRaw);
  if(!q || /^\d+$/.test(q)) return [];
  var variants = [q];
  var noAdmin = q.replace(/(地區|區|鄉|鎮|市)([^區鄉鎮市]會)$/,"$2");
  if(noAdmin !== q) variants.push(noAdmin);
  var noSuffix = q.replace(/(商業銀行|商銀|銀行|銀)$/,"");
  if(noSuffix !== q && noSuffix.length >= 2) variants.push(noSuffix);
  var caps = variants.map(function(v){ return fuzzyCap(v.length); });
  var best = {}; /* code -> {code,dist,old} */
  function consider(code, text, oldEntry){
    if(!text) return;
    for(var i=0;i<variants.length;i++){
      var v = variants[i], cap = caps[i];
      if(Math.abs(text.length - v.length) > cap) continue;
      var d = editDist(v, text, cap);
      if(d > cap) continue;
      if(oldEntry) d += 0.25;
      var cur = best[code];
      if(!cur || d < cur.dist) best[code] = {code:code, dist:d, old:oldEntry||null};
    }
  }
  bankCodes.forEach(function(code){
    bankSearchText[code].forEach(function(t){ consider(code, t, null); });
  });
  OLD_BANKS.forEach(function(e, ei){
    e.names.forEach(function(n, ni){
      var t = oldNormNames[ei][ni];
      var t2 = oldNormAlt[ei][ni];
      e.codes.forEach(function(code){
        consider(code, t, e);
        if(t2 !== t) consider(code, t2, e);
      });
    });
  });
  var out = Object.keys(best).map(function(c){ return best[c]; });
  out.sort(function(a,b){ return a.dist-b.dist || (a.code<b.code?-1:1); });
  return out;
}
/* 3 碼代碼打錯一位：只列候選讓使用者點選，絕不自動猜（猜錯就是別家銀行） */
function fuzzyBankCode(qRaw){
  var q = norm(qRaw);
  var out = [], seen = {};
  function hamming1(a,b){
    var d = 0;
    for(var i=0;i<3;i++) if(a[i] !== b[i]) d++;
    return d === 1;
  }
  bankCodes.forEach(function(code){
    if(hamming1(q, code) && !seen[code]){ seen[code]=1; out.push({code:code, dist:1, old:null}); }
  });
  OLD_BANKS.forEach(function(e){
    if(e.oldCode && hamming1(q, e.oldCode)){
      (e.oldCodeCodes || e.codes).forEach(function(code){
        if(!seen[code]){ seen[code]=1; out.push({code:code, dist:1, old:e}); }
      });
    }
  });
  /* 現行銀行排前面，舊代碼導向的排後面，避免候選太多把現行銀行擠掉 */
  out.sort(function(a,b){
    return (a.old?1:0)-(b.old?1:0) || (a.code<b.code?-1:1);
  });
  return out;
}
/* 容錯候選是否明確到可以直接顯示結果（仍會加提示請使用者確認） */
function isFuzzyAuto(cands){
  if(!cands.length) return false;
  var best = cands[0], second = cands[1];
  return (best.dist <= 1 && (!second || second.dist >= best.dist + 0.5))
    || (cands.length === 1 && best.dist <= 1.5);
}
/* 分行欄容錯：在命中的銀行（或全部銀行）裡找名稱最接近的分行；
   4 碼分行編號打錯一位也找得到。回傳 {list,total}，list 最多 8 個。 */
function fuzzyBranches(qRaw, allowed){
  var q = norm(qRaw);
  if(!q) return {list:[], total:0};
  var core = q.replace(/(分行|分社|支行)$/,"");
  var isCode4 = /^\d{4}$/.test(q);
  if(!isCode4 && /^\d+$/.test(q)) return {list:[], total:0};
  ensureBranchNorm();
  var cap = fuzzyCap(core.length);
  var out = [];
  /* 已限定銀行且家數少時，只掃該行的分行，不掃全部近五千筆 */
  var idxs = null;
  if(allowed){
    var codes = Object.keys(allowed);
    if(codes.length <= 8) idxs = scopedIdxs(codes);
  }
  var n = idxs ? idxs.length : BRANCHES.length;
  for(var k=0;k<n;k++){
    var i = idxs ? idxs[k] : k;
    var b = BRANCHES[i];
    if(allowed && !(b[0] in allowed)) continue;
    var d;
    if(isCode4){
      d = 0;
      for(var j=0;j<4;j++) if(b[1][j] !== q[j]) d++;
      if(d !== 1) continue;
    } else {
      d = editDist(core, branchNormCore[i], cap);
      if(d > 0){
        var d2 = editDist(q, branchNormName[i], cap);
        if(d2 < d) d = d2;
      }
      if(d > cap) continue;
    }
    out.push({b:b, dist:d, bankScore: allowed ? allowed[b[0]] : 0, key:branchKey[i]});
  }
  out.sort(function(a,b2){
    return a.dist-b2.dist || b2.bankScore-a.bankScore
      || (a.key < b2.key ? -1 : a.key > b2.key ? 1 : 0);
  });
  if(!out.length) return {list:[], total:0};
  var bestDist = out[0].dist;
  var near = out.filter(function(h){ return h.dist <= bestDist + 0.5; });
  return {list: near.slice(0,8), total: near.length};
}
/* 7 碼代碼打錯一位：列出只差一位的既有代碼供確認 */
function fuzzySeven(seven){
  var out = [];
  for(var pos=0;pos<7;pos++){
    for(var dig=0;dig<=9;dig++){
      var c = String(dig);
      if(c === seven[pos]) continue;
      var code = seven.slice(0,pos) + c + seven.slice(pos+1);
      if(branchByFull[code]) out.push(branchByFull[code]);
    }
  }
  out.sort(function(a,b){ return (a[0]+a[1] < b[0]+b[1]) ? -1 : 1; });
  return out;
}

/* core 為已正規化、已去分行尾綴的查詢字串 */
function isHeadCore(core){
  if(/^(總行|總社|營業部|總行營業部|總社營業部|營業)$/.test(core)) return true;
  /* 總行／總社／營業部打錯同音字也算（總航、總舍、營業不）；
     只接受同音／形近字互換，避免「總部」被誤判成總行 */
  var targets = ["總行","總社","營業部","總行營業部","總社營業部"];
  for(var i=0;i<targets.length;i++){
    if(core.length === targets[i].length && editDist(core, targets[i], 0.5) <= 0.5) return true;
  }
  return false;
}
/* 分行查詢的正規化只算一次（舊版每間分行都重算查詢與名稱，手機上很慢） */
function prepareBranchQuery(qRaw, bankRaw){
  var q = norm(qRaw);
  var bq = norm(bankRaw);
  var core = q.replace(/(分行|分社|支行)$/,"");
  return {
    q:q,
    core:core,
    isDigits:/^\d+$/.test(q),
    isHead:!!q && isHeadCore(core),
    bq:bq,
    bqNoAdmin:bq.replace(/(地區|區|鄉|鎮|市)(農會|漁會)$/,"$2")
  };
}
function branchScore(branch, idx, prep){
  var q = prep.q;
  if(!q) return 1;
  var core = prep.core;
  if(prep.isDigits){
    var full = branchKey[idx];
    if(q.length === 7) return full === q ? 100 : -1;
    if(q.length === 4) return branch[1] === q ? 90 : -1;
    return full.indexOf(q) >= 0 ? 40 : -1;
  }
  var name = branchNormFull[idx];
  if(name === q || name === core+"分行" || name === core+"分社") return 100;
  /* 總行／總社就是營業部：三種寫法互相通用（資料裡多數機構登記為「營業部」，
     少數登記為「總行」「總行營業部」或「總社〈營業部〉」，都算同一處）。
     農漁會的主社在資料裡登記為機構本名（例：三芝區農會），票券登記為
     「總公司」，也算總行／總社。星展、兆豐、匯豐等未設營業部的銀行
     在這裡不會命中，render() 會改列該行全部分行供挑選，不會空白。 */
  if(prep.isHead){
    if(name === core) return 100; /* 寫法完全相同者排最前 */
    if(name === "營業部" || name === "總行" || name === "總社") return 98;
    if(name === "總行營業部" || name === "總社營業部") return 98;
    if(name.indexOf("總社") === 0 && name.indexOf("營業部") >= 0) return 96; /* 總社〈營業部〉 */
    if(name.indexOf("營業部") === 0) return 94; /* 營業部（保留僅…使用） */
    if(/(^|台北)總公司$/.test(name)) return 96;
    var cleanBranch = branchCleanName[idx];
    if(cleanBranch && cleanBranch === bankCleanName[branch[0]]) return 96; /* 農漁會主社等本名登記 */
    /* 共用代碼的農漁會（南農中心所屬會員）：主社名稱與銀行欄打的名稱
       （可省略區／鄉／鎮／市）相同者，才算該會的總社 */
    if(prep.bq && !/^\d+$/.test(prep.bq) && /(農會|漁會)$/.test(cleanBranch)){
      if(branchCleanNoAdmin[idx] === prep.bqNoAdmin) return 97;
    }
    return -1;
  }
  if(core && name.indexOf(core) === 0) return 85;
  if(name.indexOf(q) >= 0 || (core && name.indexOf(core) >= 0)) return 70;
  if(branchNormAddr[idx].indexOf(q) >= 0) return 30; /* 地址命中，權重較低 */
  return -1;
}

var bankInput = document.getElementById("bankInput");
var branchInput = document.getElementById("branchInput");
var statusEl = document.getElementById("status");
var resultsEl = document.getElementById("results");
var showLimit = 60;
var lastKey = "";
var lastLimit = -1;

var ESC_MAP = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
function esc(s){
  return String(s).replace(/[&<>"']/g,function(c){ return ESC_MAP[c]; });
}
function boxesHtml(lens){
  if(!lens || !lens.length) return "";
  var rows = lens.map(function(n){
    var boxes = "";
    for(var i=0;i<n;i++) boxes += "<i></i>";
    return '<span class="boxes">'+boxes+"</span>";
  });
  return '<div class="boxes-row">'+rows.join('<span class="or">或</span>')+"</div>";
}
var digitsCache = {}, cardCache = {}, summaryCache = {};
function digitsHtml(code, branchCode, noteOnly){
  var cacheKey = code + (code === "700" ? "|" + branchCode : "") + (noteOnly ? "|note" : "");
  if(digitsCache[cacheKey]) return digitsCache[cacheKey];
  var info = acctInfo(code, branchCode);
  var html;
  if(noteOnly){
    html = info.note ? '<div class="acct-note">' + esc(info.note) + "</div>" : "";
  }else{
    html = '<div class="digits-row"><div>'
      + '<div class="lab">該銀行帳號可能碼數</div>'
      + '<div class="big">' + esc(info.label) + "</div>"
      + boxesHtml(info.lens)
      + (info.note ? '<div class="note">' + esc(info.note) + "</div>" : "")
      + "</div></div>";
  }
  digitsCache[cacheKey] = html;
  return html;
}
function cardHtml(b, showAcct){
  var code=b[0], bcode=b[1], bname=b[2], addr=b[3], phone=b[4]||"";
  var full = code+bcode;
  var cacheKey2 = full + (showAcct ? "|acct" : "|note"); if(cardCache[cacheKey2]) return cardCache[cacheKey2];
  var html = '<article class="card">'
    + '<div class="who">'+esc(BANKS[code])+' <span class="branch">'+esc(bname)+"</span></div>"
    + '<div class="code-row" aria-label="分行代碼 '+full+'">'
    +   '<div class="code-part"><div class="digits">'+code+'</div><div class="cap">銀行代碼</div></div>'
    +   '<div class="code-part branch-part"><div class="digits">'+bcode+'</div><div class="cap">分行代碼</div></div>'
    + "</div>"
    + digitsHtml(code,bcode,!showAcct)
    + (addr ? '<div class="addr"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg></span><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(BANKS[code]+" "+bname+" "+addr)+'" target="_blank" rel="noopener">'+esc(addr)+"</a></div>" : "")
    + '<div class="phone"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg></span>'
    + (phone ? '<a href="tel:+886'+esc(phone.split(/[\s~]/)[0].replace(/^0/,"").replace(/[^\d]/g,""))+'">'+esc(phone)+"</a>"
             : '<span class="none">未提供</span>')
    + "</div>"
    + "</article>";
  cardCache[cacheKey2] = html;
  return html;
}
function oldNoticeHtml(entries){
  if(!entries || !entries.length) return "";
  return entries.map(function(e){
    return '<div class="old-note" role="note"><b>「'+esc(e.label)+'」</b>'+esc(e.note)+"</div>";
  }).join("");
}
/* 摘要用短標籤：分行卡仍用 acctInfo 的 label／note 完整說明，不受影響。
   700 的 label 已是「存簿14／劃撥8」，其餘機構維持原標籤。 */
function acctSummaryLabel(code, info){
  if(info.agri) return "14／少數13";
  if(code === "039") return "10／12／14";
  return info.label;
}
/* 摘要帳號標籤維持一行：塞不下才從 17px 逐步縮小，短標籤維持原大小 */
function fitAcctLabels(){
  var els = resultsEl.querySelectorAll(".summary-stats .v.acct");
  for(var i=0;i<els.length;i++){
    var el = els[i], span = el.firstElementChild, size = 17;
    if(!span) continue;
    el.style.fontSize = "";
    while(size > 10 && span.offsetWidth > el.clientWidth){
      size -= 0.5;
      el.style.fontSize = size + "px";
    }
  }
}
window.addEventListener("resize", fitAcctLabels);
function summaryHtml(code){
  if(summaryCache[code]) return summaryCache[code];
  var info = acctInfo(code,"");
  var n = branchCount[code]||0;
  var html = '<div class="bank-summary"><div>'
    + '<div class="name">'+esc(BANKS[code])+"</div>"
    + '<div class="meta">'+(n ? "共 "+n+" 個分支機構" : "未列分支機構")
    +"</div></div>"
    + '<div class="summary-stats">'
    +   '<div class="stat"><div class="v">'+code+'</div><div class="k">銀行代碼</div></div>'
    +   '<div class="stat"><div class="v acct"><span>'+esc(acctSummaryLabel(code, info))+'</span></div><div class="k">帳號可能碼數</div></div>'
    + "</div></div>";
  summaryCache[code] = html;
  return html;
}

function bankTileHtml(code, extra){
  return '<button type="button" class="bank-tile" data-bank="'+code+'">'
    + '<div class="code">'+code+'</div><div class="nm">'+esc(BANKS[code])+"</div>"
    + '<div class="dg">'+(branchCount[code]||0)+" 個分行"
    + (extra || "") + "</div></button>";
}

function renderInner(){
  var bq = bankInput.value.trim();
  var rq = branchInput.value.trim();
  var key = bq+"|"+rq;
  if(key !== lastKey){ showLimit = 60; lastKey = key; }
  else if(showLimit === lastLimit) return; /* 相同查詢已顯示，不重掃重畫 */
  lastLimit = showLimit;

  /* 7 碼直接反查（任一欄） */
  var bqNorm = norm(bq), seven = null;
  [bqNorm, norm(rq)].forEach(function(d){ if(/^\d{7}$/.test(d)) seven=d; });

  if(!bq && !rq){
    statusEl.innerHTML = "";
    resultsEl.innerHTML = "";
    return;
  }

  var oldMatches = bq ? matchOldBanks(bq) : [];
  var matched = matchBanks(bq, oldMatches); /* null = 未輸入銀行 */
  if(oldMatches.length && matched && matched.length > 1){
    var order = {}, pos = 0;
    oldMatches.forEach(function(e){ e.codes.forEach(function(c){ if(!(c in order)) order[c] = pos++; }); });
    matched.sort(function(a,b){
      var oa = (a.code in order) ? order[a.code] : 99;
      var ob = (b.code in order) ? order[b.code] : 99;
      return oa - ob || b.score - a.score || (a.code < b.code ? -1 : 1);
    });
  }
  /* 銀行欄打錯字容錯：完全查不到時找最接近的銀行。單一明確候選直接顯示
     結果並加提示請使用者確認；多個接近候選則列出來點選，不亂猜。
     3 碼代碼打錯一位只列候選，絕不自動猜。 */
  var fuzzyBankNote = "";
  /* 弱子字串命中（例：士銀命中瑞士銀行、ctcb 命中合庫 tcb）不算查到：
     若容錯有明確的另一家候選，改走容錯流程 */
  if(matched && matched.length && matched[0].score <= 60 && !seven
     && bq && !/^\d+$/.test(bqNorm)){
    var weakCands = fuzzyBanks(bq);
    if(isFuzzyAuto(weakCands)
       && !matched.some(function(m){ return m.code === weakCands[0].code; }))
      matched = [];
  }
  if(matched && matched.length === 0 && !seven){
    var isCode3 = /^\d{3}$/.test(bqNorm);
    var cands = isCode3 ? fuzzyBankCode(bq) : fuzzyBanks(bq);
    if(!cands.length){
      statusEl.innerHTML = "";
      resultsEl.innerHTML = '<div class="empty"><div class="t">找不到「'+esc(bq)+'」這家銀行，也沒有相近的名稱</div>'
        + "試試簡稱（中信、合庫、郵局）、舊銀行名（日盛、萬泰）或 3 碼代碼（822、700）。台／臺不分，簡體字也可以，大小寫都可以。</div>";
      return;
    }
    var best = cands[0];
    var auto = !isCode3 && isFuzzyAuto(cands);
    if(auto){
      if(best.old && best.old.codes.length > 1){
        /* 舊名有多家承接（例：花其→花旗）：承接銀行全部列入讓使用者挑 */
        matched = best.old.codes.map(function(c){ return {code:c, score:99}; });
        oldMatches = [best.old];
      } else {
        matched = [{code:best.code, score:99}];
        if(best.old) oldMatches = [best.old];
      }
      fuzzyBankNote = '<div class="fuzzy-note" role="note">銀行欄「'+esc(bq)+'」查無此名稱，以下顯示最接近的<b>「'
        + esc(best.old ? best.old.label : BANKS[best.code])+'」</b>結果，請確認是不是這一家。</div>';
    } else {
      statusEl.innerHTML = (isCode3
        ? "銀行代碼「<b>"+esc(bq)+"</b>」不存在，你是不是要找下面哪一家？"
        : "找不到銀行「<b>"+esc(bq)+"</b>」，你是不是要找下面哪一家？")
        + "點一家繼續查"+(rq ? "（分行欄「"+esc(rq)+"」會保留）" : "");
      resultsEl.innerHTML = '<div class="bank-grid">' + cands.slice(0, isCode3 ? 12 : 8).map(function(m){
        return bankTileHtml(m.code, m.old ? '<br>舊名「'+esc(m.old.label)+'」導向此行' : "");
      }).join("") + "</div>";
      return;
    }
  }

  var allowed = null;
  if(matched){
    /* 只保留最高分群組，避免「銀行」這種泛稱把所有銀行都拉進來時仍可運作：
       若最高分 >=80 且有明確命中，僅取同分與次高但差距小者由使用者在摘要中挑選 */
    allowed = {};
    matched.forEach(function(m){ allowed[m.code]=m.score; });
  }

  /* 只打銀行、沒打分行，且命中多家：先列銀行讓使用者挑 */
  if(bq && !rq && matched && matched.length > 1 && matched[0].score < 100){
    statusEl.innerHTML = "「<b>"+esc(bq)+"</b>」符合 <b>"+matched.length+"</b> 家金融機構，點一家看分行：";
    resultsEl.innerHTML = fuzzyBankNote + oldNoticeHtml(oldMatches) + '<div class="bank-grid">'
      + matched.slice(0,showLimit).map(function(m){ return bankTileHtml(m.code); }).join("")
      + "</div>" + moreHtml(matched.length);
    return;
  }

  var prep = prepareBranchQuery(rq, bq);
  var hits = [];
  if(seven){
    var sevenBranch = branchByFull[seven];
    if(sevenBranch) hits.push({b:sevenBranch, score:100, bankScore:100, key:seven});
  } else {
    if(rq){
      ensureBranchNorm();
      if(prep.isHead) ensureHeadNames();
      else if(!prep.isDigits) ensureBranchAddr();
    }
    /* 已限定銀行且家數少時，只掃該行的分行，不掃全部近五千筆 */
    var idxs = null;
    if(allowed && matched.length <= 8)
      idxs = scopedIdxs(matched.map(function(m){ return m.code; }));
    var n = idxs ? idxs.length : BRANCHES.length;
    for(var k=0;k<n;k++){
      var i = idxs ? idxs[k] : k;
      var b = BRANCHES[i];
      if(allowed && !(b[0] in allowed)) continue;
      var sc = branchScore(b, i, prep);
      if(sc < 0) continue;
      hits.push({b:b, score:sc, bankScore: allowed ? allowed[b[0]] : 0, key:branchKey[i]});
    }
  }
  hits.sort(function(a,b2){
    return b2.bankScore-a.bankScore || b2.score-a.score
      || (a.key < b2.key ? -1 : a.key > b2.key ? 1 : 0);
  });

  /* 分行欄打錯字容錯：查不到分行時顯示名稱最接近的分行並提示確認；
     7 碼代碼打錯一位時顯示只差一位的既有代碼。總行類查詢不走這裡，
     由 isHeadCore 的同音容錯與下方 headFallback 處理。 */
  var branchFuzzyNote = "";
  if(hits.length === 0 && seven){
    var sevenCands = fuzzySeven(seven);
    if(sevenCands.length){
      hits = sevenCands.map(function(b){ return {b:b, score:50, bankScore:100}; });
      branchFuzzyNote = '<div class="fuzzy-note" role="note">代碼「'+seven+'」不存在，以下是只差一位數的代碼，請確認是不是你要查的分行。</div>';
    }
  } else if(hits.length === 0 && rq && !prep.isHead){
    var fb = fuzzyBranches(rq, allowed);
    if(fb.list.length){
      hits = fb.list.map(function(h){ return {b:h.b, score:50, bankScore:h.bankScore}; });
      branchFuzzyNote = '<div class="fuzzy-note" role="note">分行欄「'+esc(rq)+'」查無此分行，以下顯示名稱最接近的結果，請確認分行名稱'
        + (fb.total > fb.list.length ? "（還有 "+(fb.total-fb.list.length)+" 個相近分行，加上銀行名稱可以縮小範圍）" : "")+"。</div>";
    }
  }

  var codesInHits = {};
  hits.forEach(function(h){ codesInHits[h.b[0]]=1; });
  var singleBank = null;
  if(matched && matched.length === 1) singleBank = matched[0].code;
  else if(hits.length && Object.keys(codesInHits).length === 1) singleBank = hits[0].b[0];
  else if(matched && matched.length && !rq && matched[0].score === 100) singleBank = matched[0].code;
  /* 7 碼容錯候選可能屬於別家銀行（第一碼打錯），摘要以候選所屬銀行為準 */
  if(seven && branchFuzzyNote)
    singleBank = Object.keys(codesInHits).length === 1 ? hits[0].b[0] : null;

  /* 分行欄打總行／總社／營業部，但命中的銀行未設營業部（例：星展、兆豐、
     匯豐；或打花旗時星展那一邊）：不要讓該行消失或整頁空白，改列出
     該行全部分行，請使用者選開戶分行。只在命中一、兩家時這樣做，
     避免泛稱查詢把很多家銀行的分行全拉進來。 */
  var headFallback = [];
  if(rq && prep.isHead && !seven && matched && matched.length >= 1 && matched.length <= 2){
    matched.forEach(function(m){
      if(!(m.code in codesInHits) && (branchCount[m.code]||0) > 0) headFallback.push(m.code);
    });
  }
  function headFallbackHtml(){
    return headFallback.map(function(code){
      var rows = (branchesByBank[code]||[]).map(function(i){ return BRANCHES[i]; });
      return summaryHtml(code)
        + '<div class="old-note" role="note"><b>「'+esc(BANKS[code])+'」</b>在官方代碼檔未設「營業部／總行」分行代碼，以下列出該行全部 '+rows.length+' 個分行，請選開戶分行；分行欄改打分行名稱（例：市府、松江）可直接找到。</div>'
        + '<div class="grid">' + rows.slice(0,showLimit).map(function(b){ return cardHtml(b,false); }).join("") + "</div>";
    }).join("");
  }
  var fallbackTotal = headFallback.reduce(function(n,code){
    return Math.max(n, branchCount[code]||0);
  }, 0);

  if(hits.length === 0 && headFallback.length){
    statusEl.innerHTML = "找到 <b>"+fallbackTotal+"</b> 個分行";
    resultsEl.innerHTML = fuzzyBankNote + oldNoticeHtml(oldMatches) + headFallbackHtml()
      + moreHtml(fallbackTotal);
    return;
  }

  if(hits.length === 0){
    statusEl.innerHTML = "";
    var bankName = matched && matched.length ? BANKS[matched[0].code] : "";
    resultsEl.innerHTML = fuzzyBankNote + oldNoticeHtml(oldMatches) + (singleBank ? summaryHtml(singleBank) : "")
      + '<div class="empty"><div class="t">找不到符合的分行</div>'
      + (rq ? "「"+esc(rq)+"」在"+(bankName?esc(bankName):"所有銀行")+"底下沒有符合的分行，也找不到相近的分行名稱。分行名稱只打關鍵字就好（例：和平、敦北），不用加「分行」；也可能是分行已改名或裁撤，請以存摺／App 上的開戶分行為準。"
            : "這家機構沒有分支機構資料，銀行代碼與帳號碼數如上。")
      + "</div>";
    return;
  }
  statusEl.innerHTML = "找到 <b>"+hits.length+"</b> 個分行"
    + (hits.length > showLimit ? "，先顯示前 "+showLimit+" 個，加上分行關鍵字可以縮小範圍" : "");

  resultsEl.innerHTML = fuzzyBankNote + branchFuzzyNote + oldNoticeHtml(oldMatches) + (singleBank ? summaryHtml(singleBank) : "")
    + '<div class="grid">' + hits.slice(0,showLimit).map(function(h){ return cardHtml(h.b, !singleBank); }).join("") + "</div>"
    + (headFallback.length ? headFallbackHtml() : "")
    + moreHtml(Math.max(hits.length, fallbackTotal));
}
/* 結果浮現動畫的觸發時機：結果從無到有時播一次；點選建議、點銀行
   磚塊帶出新結果時，由呼叫端先設 forceEnter 再查詢，也播
   一次。打字逐字更新、按「顯示更多」都不重播，避免畫面一直跳動。
   動畫結束就移除 class，之後換上的新卡片不會自己再動。 */
var hadResults = false, enterTimer = 0, forceEnter = false;
function render(){
  renderInner();
  fitAcctLabels();
  var has = !!resultsEl.firstChild; /* 不用 innerHTML 檢查，避免每次查詢序列化整個結果區 */
  var animate = has && (forceEnter || !hadResults);
  forceEnter = false;
  hadResults = has;
  resultsEl.classList.remove("results-enter");
  if(enterTimer){ clearTimeout(enterTimer); enterTimer = 0; }
  if(animate){
    void resultsEl.offsetWidth; /* 強制重排，讓動畫從頭播 */
    resultsEl.classList.add("results-enter");
    enterTimer = setTimeout(function(){
      resultsEl.classList.remove("results-enter");
      enterTimer = 0;
    }, 260);
  }
}
function moreHtml(total){
  if(total <= showLimit) return "";
  return '<div class="more-wrap"><button type="button" class="more-btn" id="moreBtn">顯示更多（還有 '+(total-showLimit)+' 個）</button></div>';
}

/* 輸入合併到下一個畫面更新再查詢：快速打字時不重複掃描，結果仍即時出現。
   中文輸入法組字中先不查，組字完成才查，避免查到半成品、畫面跳動。 */
var composing = false, rafId = 0;
function schedule(){
  if(composing || rafId) return;
  if(window.requestAnimationFrame){
    rafId = window.requestAnimationFrame(function(){ rafId = 0; render(); });
  } else {
    render();
  }
}
function renderNow(){
  if(rafId && window.cancelAnimationFrame) window.cancelAnimationFrame(rafId);
  rafId = 0;
  render();
}
/* 結果被鍵盤／畫面遮住時才捲過去看（點選分行建議、語音查詢後共用） */
function scrollToResults(){
  var target = statusEl.textContent ? statusEl : resultsEl;
  var rect = target.getBoundingClientRect();
  if(rect.top > window.innerHeight * 0.65 || rect.top < 0)
    target.scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"});
}

/* 輸入即時建議：打字時在輸入框下方跳出最接近的銀行／分行，點一下填好，
   少打幾個字。銀行建議含簡稱、舊銀行名與代碼開頭（打「中」跳出中信、
   中國輸出入銀行；打「82」跳出 822、823…）；分行建議在已選銀行底下找，
   未選銀行時跨行找並顯示所屬銀行，點選會一併填好銀行欄（打「和平」
   點一家和平分行，銀行欄自動填好）。已經完全打對（全名／簡稱／代碼
   完全命中）就不再跳出，不擋結果；組字中不跳出，組字完成才顯示。 */
var cleanBankName = {}, cleanBankNameCount = {}, cleanBankNorm = {};
bankCodes.forEach(function(code){
  /* 只去掉農漁會的所屬會員附註，星展（台灣）這類括號是正式名稱的一部分，要保留 */
  var n = (BANKS[code] || "").replace(/\((農金資訊所屬會員|南農中心所屬會員)\)/g, "")
    .replace(/信用部$/, "");
  cleanBankName[code] = n;
  cleanBankNorm[code] = norm(n);
  cleanBankNameCount[n] = (cleanBankNameCount[n] || 0) + 1;
});
var oldLabelNorm = OLD_BANKS.map(function(e){ return norm(e.label); });
function bankFillValue(code){
  /* 同名機構（如多家「南農中心所屬會員」）填代碼才不會混淆，其餘填全名 */
  return cleanBankNameCount[cleanBankName[code]] > 1 ? code : cleanBankName[code];
}
function highlightHtml(text, qRaw){
  var q = (qRaw || "").trim();
  if(!q) return esc(text);
  var i = text.toLowerCase().indexOf(q.toLowerCase());
  if(i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>"
    + esc(text.slice(i + q.length));
}
function bankSuggestItems(qRaw){
  var q = norm(qRaw);
  if(!q || q.length > 12) return [];
  var isDigits = /^\d+$/.test(q);
  if(isDigits && q.length > 3) return []; /* 7 碼反查交給結果區 */
  var qAlt = q.replace(/(地區|區|鄉|鎮|市)(農會|漁會)/g, "$2");
  var qq = q.replace(/信合社/g, "信用合作社");
  var qVars = [q];
  if(qAlt !== q) qVars.push(qAlt);
  if(qq !== q && qVars.indexOf(qq) < 0) qVars.push(qq);
  var items = [], exact = false;
  function bestScore(texts){
    var best = -1, bestText = "";
    texts.forEach(function(t){
      qVars.forEach(function(qv){
        var cand = -1;
        if(t === qv) exact = true;
        else if(t.indexOf(qv) === 0) cand = 300 - t.length * 2;
        else if(t.indexOf(qv) >= 0) cand = 200 - t.length * 2;
        else if(qv.indexOf(t) >= 0 && t.length >= 2) cand = 150 - t.length * 2;
        if(cand > best){ best = cand; bestText = t; }
      });
    });
    return {score:best, text:bestText};
  }
  bankCodes.forEach(function(code){
    if(isDigits){
      if(code === q) exact = true;
      else if(code.indexOf(q) === 0)
        items.push({score:290, name:cleanBankName[code], sub:"", codeLabel:code,
          fill:bankFillValue(code), sortKey:code});
      return;
    }
    var r = bestScore(bankSearchText[code]);
    if(r.score < 0) return;
    /* 機構全名就以查詢開頭者優先（打「中」先出中信、郵局、中國輸出入，
       不被中寮農會、中和農會的短寫法擠掉）；沒打到農／漁時農漁會稍後 */
    var nameNorm = cleanBankNorm[code];
    if(nameNorm.indexOf(q) === 0 || (qAlt !== q && nameNorm.indexOf(qAlt) === 0)) r.score += 6;
    if(/(農會|漁會)$/.test(cleanBankName[code]) && !/[農漁]/.test(q)) r.score -= 8;
    var sub = "";
    if(r.text && cleanBankName[code].indexOf(r.text) < 0 && r.text.length <= 8
       && !(/(農會|漁會)$/.test(r.text) && /(農會|漁會)$/.test(cleanBankName[code])))
      sub = r.text; /* 顯示命中的簡稱，例：中國信託商業銀行下標「中信」 */
    items.push({score:r.score, name:cleanBankName[code], sub:sub, codeLabel:code,
      fill:bankFillValue(code), sortKey:code});
  });
  OLD_BANKS.forEach(function(e, ei){
    if(isDigits){
      if(e.oldCode === q) exact = true;
      else if(e.oldCode && e.oldCode.indexOf(q) === 0)
        items.push({score:265, name:e.label,
          sub:"舊代碼 " + e.oldCode + "・" + (e.codes.length === 1
            ? "現為" + cleanBankName[e.codes[0]] : "多家承接"),
          codeLabel:e.codes.join("・"), fill:e.names[0], sortKey:e.codes[0]});
      return;
    }
    var r = bestScore(oldNormNames[ei]);
    if(r.score < 0) return;
    if(oldLabelNorm[ei].indexOf(q) === 0) r.score += 6;
    items.push({score:r.score - 25, name:e.label,
      sub:"舊名・" + (e.codes.length === 1
        ? "現為" + cleanBankName[e.codes[0]] : "多家承接，點選看承接銀行"),
      codeLabel:e.codes.join("・"), fill:e.names[0], sortKey:e.codes[0]});
  });
  if(exact) return []; /* 已完全打對，不再跳出擋結果 */
  items.sort(function(a, b){
    return b.score - a.score || (a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0);
  });
  return items.slice(0, 6);
}
function branchSuggestItems(qRaw){
  var q = norm(qRaw);
  if(!q) return [];
  var core = q.replace(/(分行|分社|支行)$/, "");
  var isDigits = /^\d+$/.test(q);
  if(isDigits && q.length > 4) return [];
  /* 已選銀行（命中 8 家以內）就在該行底下找，否則跨行找 */
  var bankQ = bankInput.value.trim();
  var matched = bankQ ? matchBanks(bankQ) : null;
  var scope = null, bankScore = {};
  if(matched && matched.length && matched.length <= 8){
    scope = [];
    matched.forEach(function(m){ scope.push(m.code); bankScore[m.code] = m.score; });
  }
  if(isDigits && !scope && q.length < 2) return [];
  ensureBranchNorm();
  var idxs = scope ? scopedIdxs(scope) : null;
  /* 掃描時只記分數與索引（跨行找時命中可能上千筆），顯示文字等取前 6 名後再組 */
  var scored = [], exactCount = 0;
  var n = idxs ? idxs.length : BRANCHES.length;
  for(var k = 0; k < n; k++){
    var i = idxs ? idxs[k] : k;
    var b = BRANCHES[i], name = branchNormName[i], bcore = branchNormCore[i];
    var score = -1;
    if(isDigits){
      if(b[1] === q) score = 290;
      else if(b[1].indexOf(q) === 0) score = 260;
    } else if(name === q){ score = 300; exactCount++; }
    else if(core && bcore === core) score = 290 - bcore.length;
    else if(core && (bcore.indexOf(core) === 0 || name.indexOf(q) === 0))
      score = 270 - bcore.length * 2;
    else if(name.indexOf(q) >= 0 || (core && name.indexOf(core) >= 0))
      score = 200 - name.length * 2;
    if(score < 0) continue;
    score += (bankScore[b[0]] || 0) / 100; /* 多家承接時，銀行分數高者優先 */
    scored.push({score:score, idx:i});
  }
  /* 打「總」時補上總行建議：多數銀行的總行登記為「營業部」，名稱裡沒有
     「總」字，光靠分行名稱比對跳不出來；點選填入「總行」即可查到營業部 */
  var headItem = null;
  if(scope && scope.length <= 2 && q === "總"
     && !scored.some(function(sc){ return BRANCHES[sc.idx][2].replace(/\(.*?\)/g, "").indexOf("總") === 0; })){
    var headCode = "";
    if(scope.length === 1){
      ensureHeadNames();
      var prep = prepareBranchQuery("總行", bankQ), bestHead = -1;
      (branchesByBank[scope[0]] || []).forEach(function(i){
        var sc = branchScore(BRANCHES[i], i, prep);
        if(sc > bestHead){ bestHead = sc; headCode = branchKey[i]; }
      });
      if(bestHead < 94) headCode = ""; /* 未設營業部者不顯示代碼，點選後列全部分行 */
    }
    headItem = {score:295, name:"總行／總社（營業部）",
      sub:scope.length === 1 ? cleanBankName[scope[0]] : "營業部的另一種寫法",
      codeLabel:headCode, fillBranch:"總行", fillBankCode:null, sortKey:""};
    scored.push({score:295, idx:-1});
  }
  /* 只剩一個完全命中的分行（或 4 碼編號完全命中）就不再跳出 */
  if(scored.length === 1 && (exactCount === 1 || (isDigits && q.length === 4))) return [];
  scored.sort(function(a, b){
    var ka = a.idx < 0 ? "" : branchKey[a.idx], kb = b.idx < 0 ? "" : branchKey[b.idx];
    return b.score - a.score || (ka < kb ? -1 : ka > kb ? 1 : 0);
  });
  return scored.slice(0, 6).map(function(sc){
    if(sc.idx < 0) return headItem;
    var b = BRANCHES[sc.idx];
    var dispName = b[2].replace(/\(.*?\)/g, "");
    return {score:sc.score, name:dispName,
      sub:cleanBankName[b[0]] === dispName ? "" : cleanBankName[b[0]],
      codeLabel:b[0] + b[1], fillBranch:dispName, fillBankCode:b[0],
      sortKey:b[0] + b[1]};
  });
}
function setupSuggest(input, box, buildItems, onPick){
  var items = [], active = -1;
  function hide(){
    box.hidden = true; box.innerHTML = ""; items = []; active = -1;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }
  function show(){
    if(composing){ hide(); return; }
    items = buildItems(input.value);
    active = -1;
    if(!items.length){ hide(); return; }
    box.innerHTML = items.map(function(it, i){
      return '<button type="button" tabindex="-1" role="option" aria-selected="false"'
        + ' class="suggest-item" id="' + box.id + "-" + i + '" data-idx="' + i + '">'
        + '<span class="s-main"><span class="s-name">' + highlightHtml(it.name, input.value) + "</span>"
        + (it.sub ? '<span class="s-sub">' + highlightHtml(it.sub, input.value) + "</span>" : "")
        + '</span><span class="s-code">' + esc(it.codeLabel) + "</span></button>";
    }).join("");
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.removeAttribute("aria-activedescendant");
  }
  function setActive(i){
    active = i;
    for(var k = 0; k < box.children.length; k++){
      box.children[k].classList.toggle("active", k === i);
      box.children[k].setAttribute("aria-selected", k === i ? "true" : "false");
    }
    if(i >= 0) input.setAttribute("aria-activedescendant", box.id + "-" + i);
    else input.removeAttribute("aria-activedescendant");
  }
  function pick(i){
    if(i < 0 || i >= items.length) return false;
    var it = items[i];
    hide();
    onPick(it);
    return true;
  }
  /* 按下建議時不要讓輸入框失焦（鍵盤不收起），放開的 click 再填入 */
  box.addEventListener("pointerdown", function(e){ e.preventDefault(); });
  box.addEventListener("click", function(e){
    var t = e.target.closest ? e.target.closest("[data-idx]") : null;
    if(t) pick(parseInt(t.getAttribute("data-idx"), 10));
  });
  box.addEventListener("pointerover", function(e){
    var t = e.target.closest ? e.target.closest("[data-idx]") : null;
    if(t) setActive(parseInt(t.getAttribute("data-idx"), 10));
  });
  input.addEventListener("focus", show);
  input.addEventListener("blur", function(){
    /* 稍等一下再收起，讓點選建議的 click 先完成 */
    window.setTimeout(function(){
      if(document.activeElement !== input) hide();
    }, 120);
  });
  return {
    show:show, hide:hide,
    move:function(d){
      if(box.hidden || !items.length) return false;
      var nxt = active + d;
      if(nxt < 0) nxt = items.length - 1;
      if(nxt >= items.length) nxt = 0;
      setActive(nxt);
      return true;
    },
    pickActive:function(){ return active >= 0 ? pick(active) : false; }
  };
}
var bankSuggest = setupSuggest(bankInput, document.getElementById("bankSuggest"),
  bankSuggestItems, function(it){
    bankInput.value = it.fill;
    forceEnter = true; /* 點選建議帶出新結果，浮現一次 */
    renderNow();
    branchInput.focus({preventScroll:true}); /* 鍵盤不收起，接著打分行 */
  });
var branchSuggest = setupSuggest(branchInput, document.getElementById("branchSuggest"),
  branchSuggestItems, function(it){
    branchInput.value = it.fillBranch;
    var bankQ = bankInput.value.trim();
    var matched = bankQ ? matchBanks(bankQ) : null;
    /* 銀行欄還沒明確選定這家時，一併填好（跨行挑分行時最有用） */
    if(it.fillBankCode
       && !(matched && matched.length === 1 && matched[0].code === it.fillBankCode))
      bankInput.value = bankFillValue(it.fillBankCode);
    forceEnter = true;
    renderNow();
    branchInput.blur(); /* 收起鍵盤看結果 */
    scrollToResults();
  });

[bankInput, branchInput].forEach(function(input){
  var suggest = input === bankInput ? bankSuggest : branchSuggest;
  input.addEventListener("input", function(){ schedule(); suggest.show(); });
  input.addEventListener("compositionstart", function(){ composing = true; suggest.hide(); });
  input.addEventListener("compositionend", function(){
    composing = false; schedule(); suggest.show();
  });
  input.addEventListener("blur", function(){ composing = false; });
  input.addEventListener("keydown", function(e){
    if(composing || e.isComposing) return;
    if(e.key === "ArrowDown"){ if(suggest.move(1)) e.preventDefault(); }
    else if(e.key === "ArrowUp"){ if(suggest.move(-1)) e.preventDefault(); }
    else if(e.key === "Escape"){ suggest.hide(); }
    /* 按 Enter（手機鍵盤的搜尋鍵）收起鍵盤，直接看結果；
       已用方向鍵選了建議時，Enter 改為填入該建議 */
    else if(e.key === "Enter"){
      if(suggest.pickActive()){ e.preventDefault(); return; }
      suggest.hide(); renderNow(); input.blur();
    }
  });
});
/* 語音查詢：說「中信敦北」自動拆成銀行＋分行填入，只說銀行或只說分行也可以；
   聽錯同音字時把聽到的原文填入，交給既有容錯顯示最接近的結果並提醒確認。 */
var voiceBtn = document.getElementById("voiceBtn");
var voiceTitle = document.getElementById("voiceTitle");
var voiceMsg = document.getElementById("voiceMsg");
function voiceSay(html, isError){
  voiceMsg.innerHTML = html;
  voiceMsg.className = "voice-msg" + (isError ? " error" : "");
  voiceMsg.hidden = !html;
}
function voiceBranchBest(codes, branchPart, bankPart){
  ensureBranchNorm();
  var prep = prepareBranchQuery(branchPart, bankPart);
  if(prep.isHead) ensureHeadNames();
  else if(!prep.isDigits) ensureBranchAddr();
  var best = -1;
  codes.forEach(function(code){
    (branchesByBank[code] || []).forEach(function(i){
      var sc = branchScore(BRANCHES[i], i, prep);
      if(sc > best) best = sc;
    });
  });
  return best;
}
function voiceBranchFuzzyOk(codes, branchPart){
  var allowed = {};
  codes.forEach(function(c){ allowed[c] = 100; });
  var r = fuzzyBranches(branchPart, allowed);
  return r.list.length && r.list[0].dist <= 1;
}
/* 整句尾巴只有這些字時是銀行名的一部分，不要拆成分行 */
var VOICE_SUFFIX_ONLY = /^(農會|漁會|銀行|商業銀行|分行|分社|信用合作社|信合社)$/;
function parseVoiceText(raw){
  var text = String(raw || "").replace(/[\s　，。、,.!?！？:：;；「」『』"'’]/g, "");
  text = text.replace(/^(請幫我|幫我|請|查詢|查一下|查|搜尋|找一下|找)+/, "")
             .replace(/(謝謝|谢谢)$/, "");
  if(!text) return null;
  var i, bankPart, branchPart, matched, codes, bScore, total;
  /* 1) 銀行＋分行拆分：銀行須明確命中（80 分以上），分行須在該行底下找得到
        （含總行＝營業部）；分行聽錯同音字時容錯找得到也算 */
  var best = null;
  for(i = 2; i <= text.length - 2; i++){
    bankPart = text.slice(0, i);
    branchPart = text.slice(i);
    /* 「三芝農會」「中國信託商業銀行」這類整句就是銀行名，不要把尾巴拆成分行 */
    if(VOICE_SUFFIX_ONLY.test(branchPart)) continue;
    var variants = [bankPart];
    var stripped = bankPart.replace(/(商業銀行|銀行)$/, "");
    if(stripped !== bankPart && stripped.length >= 2) variants.push(stripped);
    for(var v = 0; v < variants.length; v++){
      matched = matchBanks(variants[v]);
      if(!matched || !matched.length || matched[0].score < 80) continue;
      codes = matched.filter(function(m){ return m.score === matched[0].score; })
                     .map(function(m){ return m.code; });
      bScore = voiceBranchBest(codes, branchPart, variants[v]);
      if(bScore < 70 && voiceBranchFuzzyOk(codes, branchPart)) bScore = 65;
      if(bScore < 70 && bScore !== 65) continue;
      total = matched[0].score + bScore + i * 0.1; /* 同分時銀行名較長者優先 */
      if(!best || total > best.total)
        best = {bank:variants[v], branch:branchPart, quality:3, total:total};
    }
  }
  /* 2) 只說銀行：整句完全命中銀行名時，優先於弱拆分（例：三芝農會） */
  var wholeVariants = [text];
  var wholeStripped = text.replace(/(商業銀行|銀行)$/, "");
  if(wholeStripped !== text && wholeStripped.length >= 2) wholeVariants.push(wholeStripped);
  for(var w = 0; w < wholeVariants.length; w++){
    matched = matchBanks(wholeVariants[w]);
    if(matched && matched.length && matched[0].score >= 80
       && (!best || best.total < 190))
      return {bank:wholeVariants[w], branch:"", quality:2};
  }
  if(best) return best;
  /* 2b) 開頭是完全命中的銀行名、後面接分行但該行查無此分行（例：郵局和平）：
        照樣拆開填入，結果區會顯示該銀行並提示找不到分行 */
  for(i = text.length - 2; i >= 2; i--){
    bankPart = text.slice(0, i);
    branchPart = text.slice(i);
    if(VOICE_SUFFIX_ONLY.test(branchPart)) continue;
    matched = matchBanks(bankPart);
    if(matched && matched.length && matched[0].score >= 99)
      return {bank:bankPart, branch:branchPart, quality:2.5};
  }
  /* 3) 銀行聽錯同音字＋分行：填聽到的原文，結果區容錯會顯示最接近的銀行 */
  for(i = 2; i <= text.length - 2; i++){
    bankPart = text.slice(0, i);
    branchPart = text.slice(i);
    if(VOICE_SUFFIX_ONLY.test(branchPart)) continue;
    var cands = fuzzyBanks(bankPart);
    if(!isFuzzyAuto(cands)) continue;
    codes = (cands[0].old && cands[0].old.codes.length > 1)
      ? cands[0].old.codes : [cands[0].code];
    bScore = voiceBranchBest(codes, branchPart, bankPart);
    if(bScore >= 70 || voiceBranchFuzzyOk(codes, branchPart))
      return {bank:bankPart, branch:branchPart, quality:2.5};
  }
  /* 4) 只說分行（跨行找，結果列出同名分行供挑選） */
  if(voiceBranchBest(bankCodes, text, "") >= 85)
    return {bank:"", branch:text, quality:2};
  /* 5) 都拆不出來：原文填銀行欄，交給容錯／找不到提示處理 */
  return {bank:text, branch:"", quality:0};
}
var recog = null, voiceListening = false;
function voiceResetBtn(){
  voiceListening = false;
  voiceBtn.classList.remove("listening");
  voiceBtn.setAttribute("aria-pressed", "false");
  voiceTitle.textContent = "語音查詢";
}
voiceBtn.addEventListener("click", function(){
  if(voiceListening && recog){ recog.stop(); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){
    voiceSay("<b>這個瀏覽器不支援語音辨識。</b>請改用 Safari 或 Chrome 開啟這個工具再試，或點輸入框，用鍵盤上的麥克風聽寫。", true);
    return;
  }
  voiceSay("");
  bankSuggest.hide(); branchSuggest.hide();
  recog = new SR();
  recog.lang = "zh-TW";
  recog.interimResults = false;
  recog.maxAlternatives = 3;
  recog.continuous = false;
  recog.onstart = function(){
    voiceListening = true;
    voiceBtn.classList.add("listening");
    voiceBtn.setAttribute("aria-pressed", "true");
    voiceTitle.textContent = "聆聽中…再點一下停止";
  };
  recog.onresult = function(e){
    var alts = e.results[0], picked = null, heard = "";
    for(var a = 0; a < alts.length; a++){
      var parsed = parseVoiceText(alts[a].transcript);
      if(parsed && (!picked || parsed.quality > picked.quality)){
        picked = parsed;
        heard = String(alts[a].transcript || "").trim();
      }
      if(picked && picked.quality >= 3) break;
    }
    if(!picked) return;
    bankInput.value = picked.bank;
    branchInput.value = picked.branch;
    forceEnter = true;
    renderNow();
    voiceSay("聽到「<b>" + esc(heard) + "</b>」" +
      (picked.bank && picked.branch ? "，已填入銀行「" + esc(picked.bank) + "」＋分行「" + esc(picked.branch) + "」。" :
       picked.branch ? "，已填入分行欄。" : "，已填入銀行欄。"));
    scrollToResults();
  };
  recog.onerror = function(e){
    if(e.error === "aborted") return;
    if(e.error === "not-allowed" || e.error === "service-not-allowed"){
      /* 公開連結的外層頁面會擋麥克風，權限其實可能已開，不要叫使用者去改設定 */
      voiceSay("<b>這個頁面被外層頁面擋住麥克風，無法語音查詢</b>（你的麥克風權限可能已經有開，不用再去設定）。請點輸入框，用鍵盤上的麥克風聽寫；或用 Safari／Chrome 直接開啟這個連結再試。", true);
    } else if(e.error === "no-speech"){
      voiceSay("<b>沒聽到聲音。</b>請再點一次語音查詢，靠近手機說銀行與分行名稱。", true);
    } else if(e.error === "audio-capture"){
      voiceSay("<b>找不到可用的麥克風。</b>請確認裝置麥克風正常，或點輸入框用鍵盤上的麥克風聽寫。", true);
    } else if(e.error === "network"){
      voiceSay("<b>語音辨識連線失敗。</b>請確認網路後再試，或直接打字查詢。", true);
    } else {
      voiceSay("<b>語音查詢失敗。</b>請再試一次，或點輸入框用鍵盤上的麥克風聽寫。", true);
    }
  };
  recog.onend = function(){ voiceResetBtn(); };
  try{ recog.start(); }
  catch(err){
    voiceResetBtn();
    voiceSay("<b>語音查詢啟動失敗。</b>請再試一次，或點輸入框用鍵盤上的麥克風聽寫。", true);
  }
});

document.getElementById("clearBtn").addEventListener("click", function(){
  bankSuggest.hide(); branchSuggest.hide();
  voiceSay("");
  bankInput.value=""; branchInput.value=""; renderNow(); bankInput.focus();
});
var finePointer = !!(window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches);
var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
resultsEl.addEventListener("click", function(e){
  var t = e.target;
  var tile = t.closest ? t.closest("[data-bank]") : null;
  if(tile){
    bankInput.value = tile.getAttribute("data-bank");
    forceEnter = true;
    renderNow();
    window.scrollTo({top:0, behavior: reduceMotion ? "auto" : "smooth"});
    if(finePointer) branchInput.focus({preventScroll:true});
    return;
  }
  if(t.id === "moreBtn"){ showLimit += 120; renderNow(); return; }
});

render();
/* 桌機開啟即聚焦銀行欄，少點一次；手機不自動彈鍵盤，避免遮住說明 */
if(finePointer) bankInput.focus({preventScroll:true});
/* 閒置時先建好分行名稱索引，之後打分行欄不用等第一次掃描近五千筆；
   地址／總行索引等第一次真的需要時才建，開啟頁面後不一次全建造成卡頓 */
function prebuildIndexes(){ ensureBranchNorm(); }
if(window.requestIdleCallback) window.requestIdleCallback(prebuildIndexes, {timeout:3000});
else if(window.setTimeout) window.setTimeout(prebuildIndexes, 2500);
window.__bankAppReady = true;
