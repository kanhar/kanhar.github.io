const CARPENTRY_DATA = {
    "Dining Table": {
        "Desc": "A table Ralph and I made in a woodshop in South Portland, Maine during the pandemic.",
        "Cuisine": "Dining Table",
        "Images": [
            "media/carpentry/table/image001.webp",
            "media/carpentry/table/image002.webp",
            "media/carpentry/table/image003.webp",
            "media/carpentry/table/image004.webp",
            "media/carpentry/table/image005.webp",
            "media/carpentry/table/image006.webp",
            "media/carpentry/table/image007.webp",
            "media/carpentry/table/image008.webp",
            "media/carpentry/table/image009.webp",
            "media/carpentry/table/image010.webp",
            "media/carpentry/table/image011.webp",
            "media/carpentry/table/image012.webp",
            "media/carpentry/table/image013.webp",
            "media/carpentry/table/image014.webp",
            "media/carpentry/table/image015.webp"
        ]
    }
};

SiteGallery.renderCollectionPage({
    page: "carpentry.html",
    title: "Carpentry",
    groupKey: "Cuisine",
    data: CARPENTRY_DATA
});
