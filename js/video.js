const VIDEO_DATA = {
    "Spillian 10.19.2019": {
        "subtitle": "Kanhar Munshi & Carolyn Dawn Campo, Fleischmanns, NY",
        "video_url": "https://www.youtube.com/embed/YvGxuIvkIo4",
        "video_image": "img/videoSpillianShort.jpg"
    },
    "Calcutta 02.19.2020": {
        "subtitle": "Kanhar Munshi & Carolyn Dawn Campo, Calcutta, India",
        "video_url": "https://www.youtube.com/embed/OljW9di0_TY",
        "video_image": "img/videoCalcuttaPreview.jpg"
    }
};

SiteGallery.renderEmbedPage({
    page: "video.html",
    title: "Wedding",
    embedType: "video",
    parentCrumb: { label: "Travel", href: "travel.html" },
    data: VIDEO_DATA
});
