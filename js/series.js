// Series page: live search.

(function () {
    "use strict";

    const search = document.getElementById("series-search");
    const items = document.querySelectorAll(".series-list > li");
    const emptyMessage = document.getElementById("series-empty");

    function filterSeries() {
        const query = search.value.trim().toLowerCase();
        let matches = 0;

        items.forEach(function (item) {
            const found = item.textContent.toLowerCase().includes(query);
            item.hidden = !found;
            if (found) {
                matches += 1;
            }
        });

        emptyMessage.hidden = matches > 0;
    }

    search.addEventListener("input", filterSeries);
    filterSeries();
})();
