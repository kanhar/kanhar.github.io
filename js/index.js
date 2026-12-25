const HOME_ITEMS = {
    "Blog": {
        "Link": "blog.html",
        "Images": ["img/machineLearning.jpeg"]
    },
    "Travel": {
        "Link": "travel.html",
        "Images": ["media/202003/88200724_214775729927376_7998703320516527320_n_17907107089422525.webp"]
    },
    "Trails": {
        "Link": "trails.html",
        "Images": ["img/teaGarden.jpg"]
    },
    "Food": {
        "Link": "food.html",
        "Images": ["media/food/ShrimpWithCurry/image001.webp"]
    },
    "Ancestry": {
        "Link": "ancestry/main.html",
        "Images": ["ancestry/ThumbNail2.jpg"]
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
