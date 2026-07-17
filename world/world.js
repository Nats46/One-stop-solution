const map = new jsVectorMap({
    selector: "#world-map",
    map: "world",

    backgroundColor: "transparent",

    regionStyle: {
        initial: {
            fill: "#cffdffff",
            stroke: "#ffffff",
            strokeWidth: 0.5
        },
        hover: {
            fill: "#6da6ff"
        },
        selected: {
            fill: "#003366"
        }
    },

    selectedRegions: [],

    onRegionClick(event,code) {
        console.log(code);
        getCountry(code);
    },

    // onRegionTooltipShow(event, tooltip, code) {
    //     const country = tooltip.text() || code;

    //     tooltip.html(`
    //         <strong>${country}</strong>
    //     `);
    // }

    onRegionTooltipShow(event, tooltip, code) {
        console.log(code, tooltip.text());
        console.log(code)
        console.log(tooltip.text())
    }

});

const continents = {
    ID: "Asia",
    MY: "Asia",
    SG: "Asia",
    JP: "Asia",
    CN: "Asia",

    US: "North America",
    CA: "North America",
    MX: "North America",

    BR: "South America",
    AR: "South America",

    FR: "Europe",
    DE: "Europe",
    ES: "Europe",

    AU: "Oceania",
    NZ: "Oceania",

    ZA: "Africa",
    EG: "Africa"
};

async function getCountry(code) {
    try {
        const response = await fetch(
            `https://api.restcountries.com/countries/v5/code?q=${code}`,
            { headers: { 'Authorization': 'Bearer rc_live_4df8b54ffea14d82abef656b1f41a83f' } }
        );
        const json = await response.json();
        console.log("API response:", json);
        if (json && json.data && json.data.objects && json.data.objects.length > 0) {
            // Find exact match by alpha2 or alpha3 code
            const countryData = json.data.objects.find(c => 
                c.codes.alpha_2.toUpperCase() === code.toUpperCase() || 
                c.codes.alpha_3.toUpperCase() === code.toUpperCase()
            ) || json.data.objects[0]; // fallback to first object if no exact match
            
            openModal(countryData);
        } else {
            console.error("Country not found");
        }
    } catch (error) {
        console.error("Error fetching country data:", error);
    }
}


function openModal(countryData) {
    const modal = document.getElementById("world-model");
    console.log("open modal of " + countryData.names.common);
    console.log("modal : ", modal);
    const name = countryData.name.common;
    const capital = countryData.capital && countryData.capital.length > 0 
        ? countryData.capital[0].name 
        : 'N/A';
    const population = countryData.population 
        ? countryData.population.toLocaleString() 
        : 'N/A';
    const currency = countryData.currencies && countryData.currencies.length > 0 
        ? `${countryData.currencies[0].name} (${countryData.currencies[0].symbol})` 
        : 'N/A';
    const flagUrl = countryData.flag && countryData.flags.png 
        ? countryData.flags.png 
        : '';

    document.getElementById("country-name").textContent = name;
    document.getElementById("capital").textContent = capital;
    document.getElementById("population").textContent = population;
    document.getElementById("currency").textContent = currency;
    
    const flagImg = document.getElementById("country-flag");
    if (flagImg) {
        flagImg.src = flagUrl;
        flagImg.style.display = flagUrl ? "block" : "none";
    }

    modal.classList.add("show");
}

const modal = document.getElementById("world-model");
const closeBtn = document.querySelector(".close-btn");

closeBtn.onclick = () => {
    modal.classList.remove("show");
};

window.onclick = (e) => {
    if (e.target === modal) {
        modal.classList.remove("show");
    }
};

function openModal(countryData) {
    console.log(countryData);

    // fill the modal...

    modal.classList.add("show");
}