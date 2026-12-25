const FOOD_DATA = {
    "Kashmiri Rohan Josh": {
        "Desc": "<p><strong>The Rogan Josh — The Revenge of the Black Cardamom</strong></p><p>An aromatic rendition of the Kashmiri Rogan Josh cannot be made possible without the presence of a crushing dose of Black Cardamom. Grown in the foothills of the Himalayas &ndash; the brown cardamom is dried over an open flame to give it a characteristic smoky profile. It brings out the essence of the pepper flavor in a way only a paprikash loving Hungarian would fully appreciate &ndash; but that the Kashmiris used to put the Rogan Josh on a pedestal.</p><p>Recipes call for it to be cooked whole, crushed, the outer layer taken out &ndash; but the irreverent Kashmiri could care less &ndash; the incorrect way to use is it, is it use it in all its splendor &ndash; crack open the shell, extract the seeds, crush them &ndash; and then put both the crushed seeds and the shell into whatever it is you are cooking. This pseudo sacred act is not one for your regular omelette, after all the black cardamom could care less about a mundane chicken tikka masala, or a lentil stew &ndash; it wants to influence the dish no Kashmiri lives without. The Rogan Josh.</p><p>The Rosh may intimidate some &ndash; but with the correct use of black Cardamon, some aniseed powder, ginger powder, a few cloves &ndash; and some red chilli powder- any chef worth his cardamom could get a slice of Kashmir into their homes.</p><p>The way one would proceed irreverently would be to:</p><p>-&nbsp; Get about 2 pounds of Meat &ndash; whatever kind that has a lot of fat and bones. </p><p>-&nbsp; Salt it.</p><p>-&nbsp; Light fry it with an oil &ndash; medium heat. Medium heat is key. If your first time &ndash; go even lower.</p><p>-&nbsp; Crush the black cardamoms and cloves &ndash; about 4 each of both&ndash; and throw it in &ndash; shell and seeds and all.</p><p>-&nbsp; With a pair of tongs, flip the meat so that it cooks uniformly</p><p>-&nbsp; Water from the meat will intimidate the novice chef as it floods the pan&ndash; hang in there &ndash; let it evaporate.</p><p>-&nbsp; When it does, the original oil will be visible - throw in 3 tea spoons of Red Chilli powder.</p><p>-&nbsp; Stir, stir and stir quick &ndash; you have 15 seconds to do so before you douse the pan with a cup of water. And stir again.</p><p>-&nbsp; The chilli and oil at this point are now emulsified.</p><p>-&nbsp; Let the water come to a simmer.</p><p>-&nbsp; Add a teaspoon each of Aniseed powder, and ginger powder &ndash; and if you want add more of each &ndash; but just remember the black cardamom don&rsquo;t like being over-powered, it might just get angry! &nbsp;</p><p>-&nbsp; Pressure cook the daylights of it &ndash; most recipes say 10m, but the irreverent Kashmiri says 20 is better</p><p>-&nbsp; When de-pressurized, the cooking is over, but the process has just begun - refrigerate. Yes, refrigerate!</p><p>-&nbsp; Most recipes would entice you to chow down ASAP&ndash; but only a true connoisseur of the Rogan Josh would know that it must be eaten the next day. Unless you want to join the ranks of Reverent Kashmiri&rsquo;s &hellip; wait!</p><p>-&nbsp; The next day host a lavish dinner party, cook white rice with a brick of butter in it, seriously don&rsquo;t hold back.</p><p>-&nbsp; Re-heat the Rogan in a regular sauce pan on a low flame &ndash; serve as is, and talk up the smokey flavor of the black cardamon!</p><p>-&nbsp; Pair with a Campari spritz, two parts prosecco, two part&rsquo;s soda, one part Campari. Throw in a wedge of orange.</p>",
        "Cuisine": "Kashmiri",
        "Images": [
            "media/food/RoganJosh/image005.webp",
            "media/food/RoganJosh/image001.webp",
            "media/food/RoganJosh/image002.webp",
            "media/food/RoganJosh/image003.webp",
            "media/food/RoganJosh/image004.webp"
        ]
    },
    "Kashmiri Kalia": {
        "Desc": "...",
        "Cuisine": "Kashmiri",
        "Images": [
            "media/food/Kalia/image009.webp",
            "media/food/Kalia/image003.webp"
        ]
    },
    "Keral Shrimp with Curry Leaf": {
        "Desc": "...",
        "Cuisine": "South Indian",
        "Images": [
            "media/food/ShrimpWithCurry/image001.webp"
        ]
    },
    "Persian Lentil Stew": {
        "Desc": "...",
        "Cuisine": "Persian",
        "Images": [
            "media/food/PersianLentilStew/image001.webp"
        ]
    },
    "Butter Chicken": {
        "Desc": "...",
        "Cuisine": "North Indian",
        "Images": [
            "media/food/ButterChicken/image001.webp"
        ]
    },
    "Aijaco": {
        "Desc": "...",
        "Cuisine": "Colombian",
        "Images": [
            "media/food/Aijaco/image001.webp"
        ]
    },
    "Poached Fish with Vinegar": {
        "Desc": "...",
        "Cuisine": "Colombian",
        "Images": [
            "media/food/Aijaco/image001.webp"
        ]
    },
    "Chicken Paprikash": {
        "Desc": "<a href='https://www.tripadvisor.com/Restaurant_Review-g274887-d758267-Reviews-Kadar_Etkezde-Budapest_Central_Hungary.html' target='_blank' rel='noopener noreferrer'>Kádár Étkezde, Budapest</a>",
        "Cuisine": "Hungarian",
        "Images": [
            "media/food/ChickenPaprikash/ChickenPaprikash.webp"
        ]
    },
    "Bácskai Pork Risotto": {
        "Desc": "<a href='https://www.tripadvisor.com/Restaurant_Review-g274887-d758267-Reviews-Kadar_Etkezde-Budapest_Central_Hungary.html' target='_blank' rel='noopener noreferrer'>Kádár Étkezde, Budapest</a>",
        "Cuisine": "Hungarian",
        "Images": [
            "media/food/BacksaiRisotto/pork-risotto-bacskai2.webp"
        ]
    }
};

SiteGallery.renderCollectionPage({
    page: "food.html",
    title: "Food",
    groupKey: "Cuisine",
    data: FOOD_DATA
});
