const map = new jsVectorMap({
    selector: "#world-map",
    map: "world",

    backgroundColor: "transparent",

    regionStyle: {
        initial: {
            fill: "#b5d5ff",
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

    onRegionClick(event, code) {
        console.log(code);
    },

    onRegionTooltipShow(event, tooltip, code) {
        tooltip.html(`
            <strong>${tooltip.text()}</strong><br>
            Code: ${code}
        `);
    }
});