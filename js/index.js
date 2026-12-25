const HOME_ITEMS = {
    "Blog": {
        "Link": "blog.html",
        "Images": ["img/machineLearning.jpeg"]
    },
    "Travel": {
        "Link": "travel.html",
        "Images": ["media/202003/88200724_214775729927376_7998703320516527320_n_17907107089422525.webp"]
    },
    "Startups": {
        "Link": "startups.html",
        "Images": ["img/startups-cover.svg"]
    },
    "Food": {
        "Link": "food.html",
        "Images": ["media/food/ShrimpWithCurry/image001.webp"]
    },
    "Ancestry": {
        "Link": "ancestry.html",
        "Images": ["ancestry/ThumbNail2.webp"]
    },
    "Video": {
        "Link": "video.html",
        "Images": ["img/videoSpillianShort.jpg"]
    },
    "Carpentry": {
        "Link": "carpentry.html",
        "Images": ["media/carpentry/table/image008.webp"]
    },
    "Code": {
        "Link": "https://kanhar.github.io/leetcode",
        "Images": ["img/Code.jpg"]
    }
};

SiteGallery.renderHomeGrid({
    title: "Kanhar.Net — A Life in Progress",
    items: HOME_ITEMS
});
