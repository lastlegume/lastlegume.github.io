let handRes = localStorage.getItem('dp++hand');
let prizeRes = localStorage.getItem('dp++prize');
let mulliganRes = localStorage.getItem('dp++mulligan');

document.getElementById("add").addEventListener('click', addDeck);
document.getElementById("clearStorage").addEventListener('click', clearStorage);
document.getElementById("stats").classList.add("hide");

const decks = document.getElementById("decks");
const input = document.getElementById("input");
const deckName = document.getElementById('name');
const deckLists = document.getElementById('deckList');
const exactOutput = document.getElementById("exactOutput");
const generalStats = document.getElementById("generalStats");
const toggleBasicsButton = document.getElementById("toggleBasic");
toggleBasicsButton.addEventListener('click', toggleBasic);

loadData();

deckLists.addEventListener('change', function () { populate(localStorage.getItem("dp++" + deckLists.value)); })
let nameCounter = 1;

let basics = 0;


async function addDeck() {
    if ((await populate(input.value))) {
        let opt = document.createElement('option');
        let name = deckName.value;
        let used = localStorage.getItem("dp++" + name);

        while (used || name.length == 0) {
            name = "Deck" + nameCounter;
            nameCounter++;
            used = localStorage.getItem("dp++" + name);
        }
        opt.value = name;
        opt.innerText = name;
        localStorage.setItem("dp++" + name, input.value);
        deckLists.appendChild(opt);
        opt.selected = true;
    }


}
function view(e) {
    let cards = document.getElementsByClassName("card");
    for (let i = 0; i < cards.length; i++) {
        cards[i].classList.remove("highlight");
    }
    let card = e.target;
    while (!card.className.includes("card")) {
        card = card.parentNode;
    }
    card.classList.add("highlight")
    if (card.children[3].innerText === "Basic") {
        toggleBasicsButton.innerText = "This card should not be a basic";
        toggleBasicsButton.classList.remove("hide");
    } else if (card.children[3].innerText !== "Energy" && card.children[3].innerText !== "Trainer") {
        toggleBasicsButton.innerText = "This card should be a basic";
        toggleBasicsButton.classList.remove("hide");
    } else
        toggleBasicsButton.classList.add("hide");
    getExactProbabilities((card.children[2].innerText) * 1, (basics - ((card.children[3].innerText === "Basic") ? ((card.children[2].innerText) * 1) : 0)), (card.children[3].innerText === "Basic"))
}
async function populate(str) {
    basics = 0;
    copies = 0;
    decks.innerHTML = "";
    let deck = document.createElement('div');
    deck.className = "deck";
    let totalSize = 0;
    let deckList = str.split("\n");
    console.log(deckList);
    let currentType = "p";
    for (let i = 0; i < deckList.length; i++) {
        if (deckList[i].length > 0 && !isHeader(deckList[i])) {
            let copies = deckList[i].match(/^(\d+)\s/)[1];
            let set = deckList[i].match(/\s([A-Z\-]{3,}\s[RC\d]+)\s?$/);
            totalSize += copies.trim() * 1;
            let name = deckList[i].replaceAll(/^[\d]+\s/g, "");
            name = name.replaceAll(/\s([A-Z\-]{3,}\s[RC\d]+)\s?$/g, "");
            //console.log(`${name}  ${copies} ${totalSize}`)
            let card = document.createElement("div");
            card.className = "card";
            let cardTitle = document.createElement('h5');
            cardTitle.innerText = name;
            card.appendChild(cardTitle);
            let cardSet = document.createElement('div');
            cardSet.className = "set";

            if (set)
                cardSet.innerText = set[1];
            else
                cardSet.classList.add("hide")
            card.appendChild(cardSet);

            let cardCopies = document.createElement('div');
            cardCopies.className = "copies";
            cardCopies.innerText = copies;
            let cardType = document.createElement('div');
            cardType.className = "type";
            let type = await ((currentType === "p") ? getStage(name) : currentType);
            cardType.innerText = type;
            if (type === "Basic")
                basics += copies.trim() * 1;
            card.appendChild(cardCopies);
            card.appendChild(cardType);
            card.addEventListener('click', (e) => view(e));
            deck.appendChild(card);
        } else {
            if (deckList[i].includes("Pokémon:"))
                currentType = "p";
            else if (deckList[i].includes("Trainer:"))
                currentType = "Trainer";
            else
                currentType = "Energy";

        }
    }
    if (totalSize == 60 && basics > 0) {
        document.getElementById("stats").classList.remove("hide");
        
        let mulligans = document.createElement('div');
        let basicsData = mulliganRes.split("\n")[basics].split(",");
        mulligans.innerHTML = `Expected number of mulligans: ${(basicsData[9]*1).toFixed(6)}<br>
        Expected number of basics in starting hand after mulligans: ${(basicsData.slice(1, -2).reduce((p,c,i)=>1*p+1*c*i)*1).toFixed(6)}`;
        generalStats.textContent = "";
        generalStats.appendChild(mulligans);
        
        decks.appendChild(deck);
        return true;
    }
    decks.innerText = `Invalid Deck: deck has ${totalSize} cards and ${basics} basics.`;
    return false;
}
async function getStage(name) {
    //tag teams
    if (name.includes("&") && name.includes("-GX"))
        return "Basic";
    if (name.includes(" VMAX") || name.includes(" VSTAR"))
        return "Stage 1";
    if (name.trim().includes(" V") || name.includes(" EX") || name.includes("Radiant"))
        return "Basic";

    let response = localStorage.getItem('dp+++basic');
    if (!response) {
        response = await fetch("/assets/blog/prizeprobs/evolutionStages.csv");
        response = await response.text();
        localStorage.setItem("dp++basic", response);
    }
    let list = response.split("\n");
    for (let i = 0; i < list.length; i++) {
        row = list[i].split(",");
        if (name.toLowerCase().replaceAll(/[\s-']/g, "").includes(row[1].toLowerCase().replaceAll(/[\s-']/g, "")))
            return row[3];
    }
    return "Unknown: Assumed not to be a basic"
}

async function getExactProbabilities(c, b, isBasic) {
    let prizeText = "";
    let handText = "";
    exactOutput.innerHTML = "";
    let idx = (isBasic) ? ((c) + (b * 4) + 3536) : (c) + ((b - 1) * 60);

    let handProbs = handRes.split("\n")[idx].split(",").slice(1).filter((v) => v > 0);
    let prizeProbs = prizeRes.split("\n")[idx].split(",").slice(1).filter((v) => v > 0);

    handText = "<h4>Exact Hand Probabilities:</h4>\n" + handProbs.map((v, i) => `${i} copies in hand: ${(v * 100).toFixed(5)}%`).join("<br>");
    prizeText = "<h4>Exact Prize Probabilities:</h4>\n" + prizeProbs.map((v, i) => `${i} copies in prizes: ${(v * 100).toFixed(5)}%`).join("<br>");

    
    let header = document.createElement('h3');
    header.innerHTML = "Probabilities for this card";
    exactOutput.appendChild(header);
    
    if(isBasic){
        let hand = document.createElement('div');
        hand.innerHTML = "<h4>Probability of being able to start this Pokèmon</h4> "+((1-handProbs[0])*100).toFixed(5)+"%";
        exactOutput.appendChild(hand);
    }

    let hand = document.createElement('div');
    hand.innerHTML = handText;
    exactOutput.appendChild(hand);

    let handCanvas = document.createElement('canvas');
    handCanvas.width=500;
    handCanvas.height=300;
    hist(handCanvas, { "binQuantities": handProbs.map((v)=>(v*1)) }, 7, { "xRange": [0, 7], "title": "Number In Starting Hand", "xlab": "Number in hand", "color": "#30A0FF", "mean": handProbs.reduce((p, c, i)=>p+c*i, 0), "numDigits": 4});
    exactOutput.appendChild(handCanvas);

    let prize = document.createElement('div');
    prize.innerHTML = prizeText;
    exactOutput.appendChild(prize);

    let prizeCanvas = document.createElement('canvas');
    prizeCanvas.width=500;
    prizeCanvas.height=300;
    hist(prizeCanvas, { "binQuantities": prizeProbs.map((v)=>(v*1)) }, 7, { "xRange": [0, 7], "title": "Number In Prizes", "xlab": "Number in prizes", "color": "#30A0FF", "mean": prizeProbs.reduce((p, c, i)=>p+c*i, 0), "numDigits": 4});
    exactOutput.appendChild(prizeCanvas);

}

async function loadData() {
    if (!handRes) {
        handRes = await fetch("/assets/blog/prizeprobs/combinedHandProbabilities.csv");
        handRes = await handRes.text();
        localStorage.setItem("dp++hand", handRes);
    }
    if (!prizeRes) {
        prizeRes = await fetch("/assets/blog/prizeprobs/combinedPrizeProbabilities.csv");
        prizeRes = await prizeRes.text();
        localStorage.setItem("dp++prize", prizeRes);
    }
    if (!mulliganRes) {
        mulliganRes = await fetch("/assets/blog/prizeprobs/basicsInHand.csv");
        mulliganRes = await mulliganRes.text();
        localStorage.setItem("dp++mulligan", mulliganRes);
    }
    for (let i = 0; i < localStorage.length; i++) {
        let name = localStorage.key(i);
        if (name.length > 4 && name.substring(0, 4) == "dp++" && name != "dp++mulligan" && name != "dp++hand" && name != "dp++prize" && name != "dp++basic") {
            let opt = document.createElement('option');
            name = name.substring(4);
            opt.value = name;
            opt.innerText = name;
            deckLists.appendChild(opt);
        }
    }

}

function clearStorage() {
    localStorage.clear();
    deckLists.innerHTML = '<option selected ="true" disabled="true" hidden>Choose A Deck</option>';
}
function toggleBasic() {
    let cards = document.getElementsByClassName("card");
    for (let i = 0; i < cards.length; i++) {
        if (cards[i].classList.contains("highlight")) {
            if (cards[i].children[3].innerText === "Basic") {
                if (basics - cards[i].children[2].innerText * 1 > 0) {
                    cards[i].children[3].innerText = "Not a basic";
                    toggleBasicsButton.innerText = "This card should be a basic";
                    basics -= cards[i].children[2].innerText * 1;
                    getExactProbabilities((cards[i].children[2].innerText) * 1, (basics - ((cards[i].children[3].innerText === "Basic") ? ((cards[i].children[2].innerText) * 1) : 0)), (cards[i].children[3].innerText === "Basic"))
                } else {
                    exactOutput.innerText = "You cannot remove the last basic from the deck";
                }

                return;
            } else if (cards[i].children[3].innerText.includes("Stage ") || cards[i].children[3].innerText === "Not a basic") {
                cards[i].children[3].innerText = "Basic";
                toggleBasicsButton.innerText = "This card should not be a basic";
                basics += cards[i].children[2].innerText * 1;
                getExactProbabilities((cards[i].children[2].innerText) * 1, (basics - ((cards[i].children[3].innerText === "Basic") ? ((cards[i].children[2].innerText) * 1) : 0)), (cards[i].children[3].innerText === "Basic"))
                return;

            }
        }
    }
}
function isHeader(str) {
    return /Pok[ée]mon:\s\d+/.test(str) || /Trainer:\s\d+/.test(str) || /Energy:\s\d+/.test(str) || str.toLowerCase().includes("total cards:");
}