const TRAILS_DATA = {
    "Blueberry Hiking, WA": {
        "subtitle": "See https://www.wta.org/go-outside/seasonal-hikes/fall-destinations/berry-picking-hikes",
        "url": "https://www.google.com/maps/d/u/0/embed?mid=1cWYP-5QNcAqpVChK3a1g8MYLUWIZYUZ-",
        "image": "media/trails/BlueBerry.webp"
    },
    "Glacier Peak Resort, WA": {
        "subtitle": "Pit stops en route to Glacier Peak Resort",
        "url": "https://www.google.com/maps/d/u/0/embed?mid=1wywyCo5zH1iQN9KoxbxynKQLmm6WgAV6",
        "image": "media/trails/Mt_Baker.webp"
    },
    "Sequim, WA": {
        "subtitle": "Pit stops en route to Sequim, including notably Hoodsport",
        "url": "https://www.google.com/maps/d/u/0/embed?mid=12eL4p2zUoQ_D9fTJJQDlMVPkUi8Yy72K",
        "image": "media/trails/Mt_Elinor.webp"
    }
};

SiteGallery.renderEmbedPage({
    page: "trails.html",
    title: "Trails",
    embedType: "map",
    data: TRAILS_DATA
});
