const cheerio = require("cheerio");
const BASE="https://www.gameresultsonline.com", ROOT="/kiekko-haukat96/salibandyn-harrastesarja/14221", TEAM="Insinööriliitto";
const URLS={stats:BASE+ROOT+"/statistics",groups:BASE+ROOT+"/groups",games:BASE+ROOT+"/games"};
async function load(url){const r=await fetch(url,{headers:{"user-agent":"Mozilla/5.0 (compatible; HaukkainskatStats/1.0)"}});if(!r.ok)throw new Error("GameResultsOnline HTTP "+r.status);return cheerio.load(await r.text());}
function txt($,e){return $(e).text().replace(/\s+/g," ").trim();}
function num(v){const n=Number(String(v||"").replace(/[^0-9-]/g,""));return Number.isFinite(n)?n:0;}
function parsePlayers($){const a=[];$("table.statsTable").first().find("tr").each((_,tr)=>{const row=$(tr),cell=row.find(".statMember").first().clone();cell.find("small").remove();const name=txt($,cell),team=txt($,row.find(".statPlayer").first());if(!name||team.toLocaleLowerCase("fi")!==TEAM.toLocaleLowerCase("fi"))return;a.push({name,games:num(txt($,row.find(".statGames"))),goals:num(txt($,row.find(".statGoals"))),assists:num(txt($,row.find(".statAssists"))),points:num(txt($,row.find(".statPoints"))) });});return a;}
function parseGroup($, heading) {
  let result = null;
  $(".group").each((_, el) => {
    const g = $(el);
    if (!txt($, g.find(".groupHeading")).toLocaleLowerCase("fi").includes(heading.toLocaleLowerCase("fi"))) return;
    const teams = [];
    g.find("table.groupStandings tr").each((i, tr) => {
      if (i === 0) return;
      const row = $(tr), name = txt($, row.find(".playerName"));
      if (!name) return;
      teams.push({
        position: num(txt($, row.find(".playerPosition"))),
        name,
        games: num(txt($, row.find(".playerGames"))),
        wins: num(txt($, row.find(".playerWins"))),
        draws: num(txt($, row.find(".playerDraws"))),
        losses: num(txt($, row.find(".playerLosses"))),
        goals: txt($, row.find(".playerSetPoints")),
        points: num(txt($, row.find(".playerPoints")))
      });
    });
    result = teams;
  });
  if (!result) throw new Error(heading + " sarjataulukkoa ei löytynyt");
  return result;
}
function previousText($,el,selector){let n=$(el).prev();while(n.length){const f=n.find(selector).first();if(f.length)return txt($,f);n=n.prev();}return "";}
function parseMatches($){const a=[];$(".schedule-game-row").each((_,el)=>{const row=$(el),p=row.find(".schedule-game-player"),m=row.find(".schedule-player-logo span");const home=txt($,p.first())||txt($,m.first()),away=txt($,p.last())||txt($,m.last());if(home.toLocaleLowerCase("fi")!==TEAM.toLocaleLowerCase("fi")&&away.toLocaleLowerCase("fi")!==TEAM.toLocaleLowerCase("fi"))return;const res=txt($,row.find(".schedule-game-result")),s=res.match(/(\d+)\s*-\s*(\d+)/),st=txt($,row.find(".schedule-game-status"));a.push({date:previousText($,el,".schedule-date"),group:txt($,row.find(".schedule-game-no-and-group a")),time:txt($,row.find(".schedule-game-time")),location:txt($,row.find(".schedule-game-location")),home,away,homeGoals:s?Number(s[1]):null,awayGoals:s?Number(s[2]):null,status:st||(s?"Päättynyt":"Tuleva")});});return a;}
exports.handler=async()=>{try{const [s,g,m]=await Promise.all([load(URLS.stats),load(URLS.groups),load(URLS.games)]);return{statusCode:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=60, s-maxage=120"},body:JSON.stringify({updatedAt:new Date().toISOString(),players:parsePlayers(s),standings:parseGroup(g,"A-lohko"),newStandings:parseGroup(g,"C-sarja"),matches:parseMatches(m),sources:URLS})};}catch(e){return{statusCode:502,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"},body:JSON.stringify({error:"Tietojen haku GameResultsOnlinesta epäonnistui.",detail:e.message})};}};
