// supabase/functions/api/data.js
var D = { "HAZARD_TYPES": { "tsunami": "Tsunami", "storm_surge": "Storm surge", "high_waves": "High waves", "swell_surge": "Swell surge (Kallakkadal)", "coastal_flooding": "Coastal flooding", "coastal_erosion": "Coastal erosion", "rip_current": "Rip current", "abnormal_sea": "Abnormal sea behaviour", "oil_spill": "Oil spill" }, "LABELLED": [["Tsunami warning issued after earthquake, sea water rushing in", "tsunami"], ["Is there a tsunami coming? Huge earthquake felt in Andaman", "tsunami"], ["Earthquake offshore and then a giant wave hit the harbour, tsunami!", "tsunami"], ["tsunami alert sirens going off near the coast, everyone moving to higher ground", "tsunami"], ["Massive wall of water after the quake, tsunami waves reached the village", "tsunami"], ["\u0938\u0941\u0928\u093E\u092E\u0940 \u0915\u0940 \u091A\u0947\u0924\u093E\u0935\u0928\u0940, \u0932\u094B\u0917 \u090A\u0901\u091A\u0940 \u091C\u0917\u0939 \u092A\u0930 \u091C\u093E \u0930\u0939\u0947 \u0939\u0948\u0902", "tsunami"], ["\u0938\u0941\u0928\u093E\u092E\u0940 \u0906 \u0930\u0939\u0940 \u0939\u0948 \u0915\u094D\u092F\u093E? \u092D\u0942\u0915\u0902\u092A \u0915\u0947 \u092C\u093E\u0926 \u0938\u092E\u0941\u0926\u094D\u0930 \u092A\u0940\u091B\u0947 \u0939\u091F \u0917\u092F\u093E", "tsunami"], ["\u0B9A\u0BC1\u0BA9\u0BBE\u0BAE\u0BBF \u0B8E\u0B9A\u0BCD\u0B9A\u0BB0\u0BBF\u0B95\u0BCD\u0B95\u0BC8, \u0B95\u0B9F\u0BB1\u0BCD\u0B95\u0BB0\u0BC8\u0BAF\u0BBF\u0BB2\u0BCD \u0B87\u0BB0\u0BC1\u0BA8\u0BCD\u0BA4\u0BC1 \u0BB5\u0BBF\u0BB2\u0B95\u0BBF \u0B87\u0BB0\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD", "tsunami"], ["\u0D38\u0D41\u0D28\u0D3E\u0D2E\u0D3F \u0D2E\u0D41\u0D28\u0D4D\u0D28\u0D31\u0D3F\u0D2F\u0D3F\u0D2A\u0D4D\u0D2A\u0D4D, \u0D24\u0D40\u0D30\u0D24\u0D4D\u0D24\u0D4D \u0D28\u0D3F\u0D28\u0D4D\u0D28\u0D4D \u0D2E\u0D3E\u0D31\u0D41\u0D15", "tsunami"], ["\u09B8\u09C1\u09A8\u09BE\u09AE\u09BF \u09B8\u09A4\u09B0\u09CD\u0995\u09A4\u09BE \u099C\u09BE\u09B0\u09BF, \u0989\u09AA\u0995\u09C2\u09B2 \u0996\u09BE\u09B2\u09BF \u0995\u09B0\u09BE \u09B9\u099A\u09CD\u099B\u09C7", "tsunami"], ["tsunami ka khatra hai, bhookamp ke baad lehrein badh rahi hain", "tsunami"], ["Quake of magnitude 7 near Nicobar, tsunami waves feared", "tsunami"], ["Cyclone landfall tonight, storm surge flooding low lying coastal villages", "storm_surge"], ["Storm surge pushed seawater 2 km inland as the cyclone made landfall", "storm_surge"], ["Cyclone winds and surge destroyed fishing boats at the jetty", "storm_surge"], ["Severe cyclonic storm approaching, surge of 3 metres expected", "storm_surge"], ["Cyclone hit, sea water entered houses, storm surge everywhere", "storm_surge"], ["\u091A\u0915\u094D\u0930\u0935\u093E\u0924 \u0938\u0947 \u0924\u0942\u092B\u093E\u0928\u0940 \u0932\u0939\u0930\u0947\u0902 \u0917\u093E\u0901\u0935 \u092E\u0947\u0902 \u0918\u0941\u0938 \u0917\u0908\u0902", "storm_surge"], ["\u0924\u0942\u092B\u093E\u0928 \u0915\u0947 \u0915\u093E\u0930\u0923 \u0938\u092E\u0941\u0926\u094D\u0930 \u0915\u093E \u092A\u093E\u0928\u0940 \u0918\u0930\u094B\u0902 \u092E\u0947\u0902 \u0906 \u0917\u092F\u093E", "storm_surge"], ["\u0BAA\u0BC1\u0BAF\u0BB2\u0BCD \u0B95\u0BB0\u0BC8\u0BAF\u0BC8 \u0B95\u0B9F\u0BA8\u0BCD\u0BA4\u0BA4\u0BC1, \u0B95\u0B9F\u0BB2\u0BCD \u0BA8\u0BC0\u0BB0\u0BCD \u0B8A\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BC1\u0BB3\u0BCD \u0BAA\u0BC1\u0B95\u0BC1\u0BA8\u0BCD\u0BA4\u0BA4\u0BC1", "storm_surge"], ["\u0998\u09C2\u09B0\u09CD\u09A3\u09BF\u099D\u09A1\u09BC\u09C7\u09B0 \u099C\u09B2\u09CB\u099A\u09CD\u099B\u09CD\u09AC\u09BE\u09B8\u09C7 \u0997\u09CD\u09B0\u09BE\u09AE \u09AA\u09CD\u09B2\u09BE\u09AC\u09BF\u09A4", "storm_surge"], ["\u0B2C\u0B3E\u0B24\u0B4D\u0B5F\u0B3E \u0B2A\u0B30\u0B47 \u0B38\u0B2E\u0B41\u0B26\u0B4D\u0B30 \u0B2A\u0B3E\u0B23\u0B3F \u0B17\u0B3E\u0B01\u0B30\u0B47 \u0B2A\u0B36\u0B3F\u0B32\u0B3E", "storm_surge"], ["\u0C24\u0C41\u0C2B\u0C3E\u0C28\u0C41 \u0C35\u0C32\u0C4D\u0C32 \u0C38\u0C2E\u0C41\u0C26\u0C4D\u0C30\u0C2A\u0C41 \u0C28\u0C40\u0C30\u0C41 \u0C0A\u0C33\u0C4D\u0C32\u0C4B\u0C15\u0C3F \u0C35\u0C1A\u0C4D\u0C1A\u0C3F\u0C02\u0C26\u0C3F", "storm_surge"], ["toofan aur chakravat se samundar ka paani gaon mein ghus gaya", "storm_surge"], ["Very high waves at the beach today, 4 metre waves crashing on the promenade", "high_waves"], ["Huge waves hitting the sea wall, rough sea conditions, stay away", "high_waves"], ["Waves are crazy high today, splashing over the road", "high_waves"], ["Rough sea and big waves, fishermen told not to venture out", "high_waves"], ["High wave alert, waves taller than the lighthouse base", "high_waves"], ["Monster waves at the beach, water reaching the shops", "high_waves"], ["\u0938\u092E\u0941\u0926\u094D\u0930 \u092E\u0947\u0902 \u090A\u0901\u091A\u0940 \u0932\u0939\u0930\u0947\u0902 \u0909\u0920 \u0930\u0939\u0940 \u0939\u0948\u0902, \u092E\u091B\u0941\u0906\u0930\u0947 \u0938\u092E\u0941\u0926\u094D\u0930 \u092E\u0947\u0902 \u0928 \u091C\u093E\u090F\u0901", "high_waves"], ["\u092C\u0939\u0941\u0924 \u090A\u0901\u091A\u0940 \u0932\u0939\u0930\u0947\u0902 \u0915\u093F\u0928\u093E\u0930\u0947 \u0938\u0947 \u091F\u0915\u0930\u093E \u0930\u0939\u0940 \u0939\u0948\u0902", "high_waves"], ["\u0B95\u0B9F\u0BB2\u0BBF\u0BB2\u0BCD \u0BAA\u0BC6\u0BB0\u0BBF\u0BAF \u0B85\u0BB2\u0BC8\u0B95\u0BB3\u0BCD, \u0BAE\u0BC0\u0BA9\u0BB5\u0BB0\u0BCD\u0B95\u0BB3\u0BCD \u0B95\u0B9F\u0BB2\u0BC1\u0B95\u0BCD\u0B95\u0BC1 \u0B9A\u0BC6\u0BB2\u0BCD\u0BB2 \u0BB5\u0BC7\u0BA3\u0BCD\u0B9F\u0BBE\u0BAE\u0BCD", "high_waves"], ["\u0CB8\u0CAE\u0CC1\u0CA6\u0CCD\u0CB0\u0CA6\u0CB2\u0CCD\u0CB2\u0CBF \u0C8E\u0CA4\u0CCD\u0CA4\u0CB0\u0CA6 \u0C85\u0CB2\u0CC6\u0C97\u0CB3\u0CC1, \u0CAE\u0CC0\u0CA8\u0CC1\u0C97\u0CBE\u0CB0\u0CB0\u0CC1 \u0C8E\u0C9A\u0CCD\u0C9A\u0CB0\u0CBF\u0C95\u0CC6", "high_waves"], ["\u0C38\u0C2E\u0C41\u0C26\u0C4D\u0C30\u0C02\u0C32\u0C4B \u0C2A\u0C46\u0C26\u0C4D\u0C26 \u0C05\u0C32\u0C32\u0C41, \u0C2C\u0C40\u0C1A\u0C4D\u200C\u0C15\u0C3F \u0C35\u0C46\u0C33\u0C4D\u0C32\u0C35\u0C26\u0C4D\u0C26\u0C41", "high_waves"], ["samundar mein bahut oonchi lehrein, beach pe mat jao", "high_waves"], ["Kallakkadal again, swell waves came in without any wind or warning", "swell_surge"], ["Swell surge on a calm sunny day, sea suddenly rose and flooded the shore", "swell_surge"], ["Long period swell waves flooding the coast even though there is no storm here", "swell_surge"], ["Sudden swell surge damaged boats, sky is clear and no wind", "swell_surge"], ["\u0D15\u0D33\u0D4D\u0D33\u0D15\u0D4D\u0D15\u0D1F\u0D7D \u0D2A\u0D4D\u0D30\u0D24\u0D3F\u0D2D\u0D3E\u0D38\u0D02, \u0D24\u0D40\u0D30\u0D24\u0D4D\u0D24\u0D4D \u0D15\u0D1F\u0D7D \u0D15\u0D2F\u0D31\u0D3F", "swell_surge"], ["\u0D15\u0D33\u0D4D\u0D33\u0D15\u0D4D\u0D15\u0D1F\u0D7D \u0D2E\u0D41\u0D28\u0D4D\u0D28\u0D31\u0D3F\u0D2F\u0D3F\u0D2A\u0D4D\u0D2A\u0D4D, \u0D24\u0D3F\u0D30\u0D2E\u0D3E\u0D32\u0D15\u0D7E \u0D36\u0D15\u0D4D\u0D24\u0D02", "swell_surge"], ["Kallakkadal alert issued for Kerala coast, swell surge expected", "swell_surge"], ["Swell waves from distant storm hitting our beach, no local wind", "swell_surge"], ["Sea water flooding the streets near the beach, knee deep water", "coastal_flooding"], ["Coastal flooding in the colony, houses near the shore under water", "coastal_flooding"], ["Seawater inundation in the fishing village, roads submerged", "coastal_flooding"], ["High tide flooding the market area, water entering homes", "coastal_flooding"], ["Low lying coastal area flooded, families moved to relief camp", "coastal_flooding"], ["\u0938\u092E\u0941\u0926\u094D\u0930 \u0915\u093E \u092A\u093E\u0928\u0940 \u0938\u0921\u093C\u0915\u094B\u0902 \u092A\u0930 \u092D\u0930 \u0917\u092F\u093E, \u0918\u0930\u094B\u0902 \u092E\u0947\u0902 \u092A\u093E\u0928\u0940 \u0918\u0941\u0938\u093E", "coastal_flooding"], ["\u0924\u091F\u0940\u092F \u0907\u0932\u093E\u0915\u0947 \u092E\u0947\u0902 \u092C\u093E\u0922\u093C, \u0932\u094B\u0917 \u0930\u093E\u0939\u0924 \u0936\u093F\u0935\u093F\u0930 \u092E\u0947\u0902", "coastal_flooding"], ["\u0B95\u0B9F\u0BB2\u0BCD \u0BA8\u0BC0\u0BB0\u0BCD \u0BB5\u0BC0\u0B9F\u0BC1\u0B95\u0BB3\u0BC1\u0B95\u0BCD\u0B95\u0BC1\u0BB3\u0BCD \u0BAA\u0BC1\u0B95\u0BC1\u0BA8\u0BCD\u0BA4\u0BA4\u0BC1, \u0BB5\u0BC6\u0BB3\u0BCD\u0BB3\u0BAE\u0BCD", "coastal_flooding"], ["\u0D15\u0D1F\u0D7D \u0D35\u0D46\u0D33\u0D4D\u0D33\u0D02 \u0D35\u0D40\u0D1F\u0D41\u0D15\u0D33\u0D3F\u0D7D \u0D15\u0D2F\u0D31\u0D3F, \u0D35\u0D46\u0D33\u0D4D\u0D33\u0D2A\u0D4D\u0D2A\u0D4A\u0D15\u0D4D\u0D15\u0D02", "coastal_flooding"], ["\u09B8\u09AE\u09C1\u09A6\u09CD\u09B0\u09C7\u09B0 \u099C\u09B2 \u09B0\u09BE\u09B8\u09CD\u09A4\u09BE\u09AF\u09BC, \u0989\u09AA\u0995\u09C2\u09B2\u09C7 \u09AC\u09A8\u09CD\u09AF\u09BE", "coastal_flooding"], ["samundar ka paani ghar mein ghus gaya, baadh jaisi halat", "coastal_flooding"], ["Severe coastal erosion, the beach has disappeared and houses are collapsing", "coastal_erosion"], ["Sea eating away the shoreline, erosion destroyed the coastal road", "coastal_erosion"], ["Erosion has washed away 20 metres of beach this month", "coastal_erosion"], ["Sea wall collapsed due to erosion, homes at risk of falling into sea", "coastal_erosion"], ["Shoreline erosion threatens the fishing hamlet, coconut trees falling", "coastal_erosion"], ["\u0915\u091F\u093E\u0935 \u0938\u0947 \u0915\u093F\u0928\u093E\u0930\u093E \u091F\u0942\u091F \u0930\u0939\u093E \u0939\u0948, \u0918\u0930 \u0938\u092E\u0941\u0926\u094D\u0930 \u092E\u0947\u0902 \u0917\u093F\u0930 \u0930\u0939\u0947 \u0939\u0948\u0902", "coastal_erosion"], ["\u0B95\u0B9F\u0BB2\u0BCD \u0B85\u0BB0\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1, \u0B95\u0B9F\u0BB1\u0BCD\u0B95\u0BB0\u0BC8 \u0B9A\u0BBE\u0BB2\u0BC8 \u0B9A\u0BC7\u0BA4\u0BAE\u0BCD", "coastal_erosion"], ["\u0D15\u0D1F\u0D32\u0D3E\u0D15\u0D4D\u0D30\u0D2E\u0D23\u0D02 \u0D30\u0D42\u0D15\u0D4D\u0D37\u0D02, \u0D24\u0D40\u0D30\u0D02 \u0D07\u0D1F\u0D3F\u0D2F\u0D41\u0D28\u0D4D\u0D28\u0D41, \u0D35\u0D40\u0D1F\u0D41\u0D15\u0D7E \u0D24\u0D15\u0D7C\u0D28\u0D4D\u0D28\u0D41", "coastal_erosion"], ["\u0C95\u0CA1\u0CB2\u0CCD\u0C95\u0CCA\u0CB0\u0CC6\u0CA4 \u0CA4\u0CC0\u0CB5\u0CCD\u0CB0, \u0CAE\u0CA8\u0CC6\u0C97\u0CB3\u0CC1 \u0C85\u0CAA\u0CBE\u0CAF\u0CA6\u0CB2\u0CCD\u0CB2\u0CBF", "coastal_erosion"], ["Strong rip current at the beach, two swimmers dragged out to sea", "rip_current"], ["Rip currents pulling people away from shore, lifeguards rescued a boy", "rip_current"], ["Dangerous undertow today, do not swim, current dragging people out", "rip_current"], ["Rip current warning, beach closed for swimming", "rip_current"], ["Tourists caught in rip current, one missing near the shore", "rip_current"], ["\u0924\u0947\u091C \u0927\u093E\u0930\u093E \u092E\u0947\u0902 \u0926\u094B \u0932\u094B\u0917 \u092C\u0939 \u0917\u090F, \u0938\u092E\u0941\u0926\u094D\u0930 \u092E\u0947\u0902 \u0928 \u0928\u0939\u093E\u090F\u0901", "rip_current"], ["\u0B95\u0B9F\u0BB2\u0BBF\u0BB2\u0BCD \u0B87\u0BB4\u0BC1\u0BAA\u0BCD\u0BAA\u0BC1 \u0B85\u0BA4\u0BBF\u0B95\u0BAE\u0BCD, \u0B95\u0BC1\u0BB3\u0BBF\u0BA4\u0BCD\u0BA4 \u0B87\u0BB0\u0BC1\u0BB5\u0BB0\u0BCD \u0B87\u0BB4\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1\u0B9A\u0BCD \u0B9A\u0BC6\u0BB2\u0BCD\u0BB2\u0BAA\u0BCD\u0BAA\u0B9F\u0BCD\u0B9F\u0BA9\u0BB0\u0BCD", "rip_current"], ["Undercurrent too strong, swimmer pulled out beyond the breakers", "rip_current"], ["Sea receded unusually far, fish lying on the exposed sea bed", "abnormal_sea"], ["Strange sea behaviour, water pulled back 100 metres suddenly", "abnormal_sea"], ["Abnormal tide, sea level is much lower than ever, weird", "abnormal_sea"], ["The sea changed colour and is bubbling, unusual sea behaviour", "abnormal_sea"], ["Unusual whirlpools near the harbour and sea level fluctuating", "abnormal_sea"], ["\u0938\u092E\u0941\u0926\u094D\u0930 \u0905\u091A\u093E\u0928\u0915 \u092A\u0940\u091B\u0947 \u091A\u0932\u093E \u0917\u092F\u093E, \u0905\u091C\u0940\u092C \u0928\u091C\u093C\u093E\u0930\u093E", "abnormal_sea"], ["\u0B95\u0B9F\u0BB2\u0BCD \u0B89\u0BB3\u0BCD\u0BB5\u0BBE\u0B99\u0BCD\u0B95\u0BBF\u0BAF\u0BA4\u0BC1, \u0B85\u0B9A\u0BBE\u0BA4\u0BBE\u0BB0\u0BA3 \u0BA8\u0BBF\u0BB2\u0BC8", "abnormal_sea"], ["\u0D15\u0D1F\u0D7D \u0D09\u0D7E\u0D35\u0D32\u0D3F\u0D1E\u0D4D\u0D1E\u0D41, \u0D05\u0D38\u0D3E\u0D27\u0D3E\u0D30\u0D23 \u0D2A\u0D4D\u0D30\u0D24\u0D3F\u0D2D\u0D3E\u0D38\u0D02", "abnormal_sea"], ["samundar achanak peeche chala gaya, ajeeb lag raha hai", "abnormal_sea"], ["Oil spill from the ship, black sludge washing up on the beach", "oil_spill"], ["Thick oil slick on the water, dead fish and birds covered in oil", "oil_spill"], ["Tar balls all over the beach after the tanker leak", "oil_spill"], ["Oil leak from capsized vessel spreading along the coast", "oil_spill"], ["\u0924\u0947\u0932 \u0930\u093F\u0938\u093E\u0935 \u0938\u0947 \u0938\u092E\u0941\u0926\u094D\u0930 \u0924\u091F \u0915\u093E\u0932\u093E \u0939\u094B \u0917\u092F\u093E", "oil_spill"], ["\u0B95\u0BAA\u0BCD\u0BAA\u0BB2\u0BBF\u0BB2\u0BCD \u0B87\u0BB0\u0BC1\u0BA8\u0BCD\u0BA4\u0BC1 \u0B8E\u0BA3\u0BCD\u0BA3\u0BC6\u0BAF\u0BCD \u0B95\u0B9A\u0BBF\u0BB5\u0BC1, \u0B95\u0B9F\u0BB1\u0BCD\u0B95\u0BB0\u0BC8\u0BAF\u0BBF\u0BB2\u0BCD \u0B8E\u0BA3\u0BCD\u0BA3\u0BC6\u0BAF\u0BCD", "oil_spill"], ["Chemical and oil pollution after cargo ship sank near port", "oil_spill"], ["Beautiful sunset at the beach today, calm sea and clear sky", "none"], ["Had amazing fish curry at the beach shack", "none"], ["Morning walk on the beach, peaceful and quiet", "none"], ["Cricket match tonight, who is watching?", "none"], ["New cafe opened near the promenade, great coffee", "none"], ["Surfing lessons this weekend, waves are perfect and gentle", "none"], ["Traffic jam on the highway because of the festival", "none"], ["Watching the movie about the ocean, so good", "none"], ["Beach cleanup drive this Sunday, join us", "none"], ["Election results are out today", "none"], ["The sea looks calm and normal today, enjoying with family", "none"], ["Rain in the city but nothing unusual at the coast", "none"], ["\u0906\u091C \u0938\u092E\u0941\u0926\u094D\u0930 \u0924\u091F \u092A\u0930 \u092C\u0939\u0941\u0924 \u0905\u091A\u094D\u091B\u093E \u092E\u094C\u0938\u092E \u0939\u0948", "none"], ["\u0B95\u0B9F\u0BB1\u0BCD\u0B95\u0BB0\u0BC8\u0BAF\u0BBF\u0BB2\u0BCD \u0B85\u0BB4\u0B95\u0BBE\u0BA9 \u0B9A\u0BC2\u0BB0\u0BBF\u0BAF \u0B85\u0BB8\u0BCD\u0BA4\u0BAE\u0BA9\u0BAE\u0BCD", "none"], ["\u0D15\u0D1F\u0D7D\u0D24\u0D4D\u0D24\u0D40\u0D30\u0D24\u0D4D\u0D24\u0D4D \u0D2E\u0D28\u0D4B\u0D39\u0D30\u0D2E\u0D3E\u0D2F \u0D38\u0D42\u0D30\u0D4D\u0D2F\u0D3E\u0D38\u0D4D\u0D24\u0D2E\u0D2F\u0D02", "none"], ["Mock drill for tsunami preparedness at school went well, all normal", "none"], ["Ordering seafood online, any recommendations?", "none"], ["My phone battery is dying", "none"], ["Lovely evening at the beach with friends", "none"], ["Evening stroll by the sea with family, lovely weather", "none"], ["Kids playing on the sand, nice breeze at the beach", "none"], ["Sunday at the beach with friends, ice cream and photos", "none"], ["Fishing harbour busy as usual this morning, good catch", "none"], ["Beach festival with music and food stalls tonight", "none"]], "KEYWORDS": { "tsunami": ["tsunami", "\u0938\u0941\u0928\u093E\u092E\u0940", "\u0B9A\u0BC1\u0BA9\u0BBE\u0BAE\u0BBF", "\u0D38\u0D41\u0D28\u0D3E\u0D2E\u0D3F", "\u09B8\u09C1\u09A8\u09BE\u09AE\u09BF", "\u0C38\u0C41\u0C28\u0C3E\u0C2E\u0C40", "\u0CB8\u0CC1\u0CA8\u0CBE\u0CAE\u0CBF", "earthquake", "quake", "bhookamp", "\u092D\u0942\u0915\u0902\u092A"], "storm_surge": ["storm surge", "surge", "cyclone", "landfall", "\u091A\u0915\u094D\u0930\u0935\u093E\u0924", "\u0924\u0942\u092B\u093E\u0928", "toofan", "chakravat", "\u0BAA\u0BC1\u0BAF\u0BB2\u0BCD", "\u0D1A\u0D41\u0D34\u0D32\u0D3F\u0D15\u0D4D\u0D15\u0D3E\u0D31\u0D4D\u0D31\u0D4D", "\u0998\u09C2\u09B0\u09CD\u09A3\u09BF\u099D\u09A1\u09BC", "\u099C\u09B2\u09CB\u099A\u09CD\u099B\u09CD\u09AC\u09BE\u09B8", "\u0B2C\u0B3E\u0B24\u0B4D\u0B5F\u0B3E", "\u0C24\u0C41\u0C2B\u0C3E\u0C28\u0C41"], "high_waves": ["high waves", "huge waves", "big waves", "rough sea", "giant waves", "\u090A\u0901\u091A\u0940 \u0932\u0939\u0930\u0947\u0902", "\u0932\u0939\u0930\u0947\u0902", "lehrein", "\u0B85\u0BB2\u0BC8\u0B95\u0BB3\u0BCD", "\u0C85\u0CB2\u0CC6\u0C97\u0CB3\u0CC1", "\u0C05\u0C32\u0C32\u0C41", "\u0D24\u0D3F\u0D30\u0D2E\u0D3E\u0D32", "\u09A2\u09C7\u0989", "monster waves"], "swell_surge": ["kallakkadal", "swell surge", "swell waves", "swell", "\u0D15\u0D33\u0D4D\u0D33\u0D15\u0D4D\u0D15\u0D1F\u0D7D"], "coastal_flooding": ["flooding", "flooded", "inundation", "submerged", "\u092C\u093E\u0922\u093C", "baadh", "\u0BB5\u0BC6\u0BB3\u0BCD\u0BB3\u0BAE\u0BCD", "\u0D35\u0D46\u0D33\u0D4D\u0D33\u0D2A\u0D4D\u0D2A\u0D4A\u0D15\u0D4D\u0D15\u0D02", "\u09AC\u09A8\u09CD\u09AF\u09BE", "water entering", "knee deep", "ghus gaya"], "coastal_erosion": ["erosion", "eroded", "eroding", "erode", "eating away", "\u0915\u091F\u093E\u0935", "\u0B85\u0BB0\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1", "\u0D15\u0D1F\u0D32\u0D3E\u0D15\u0D4D\u0D30\u0D2E\u0D23\u0D02", "\u0C95\u0CA1\u0CB2\u0CCD\u0C95\u0CCA\u0CB0\u0CC6\u0CA4", "sea wall collapsed"], "rip_current": ["rip current", "rip currents", "undertow", "undercurrent", "dragged out", "pulled out", "\u0B87\u0BB4\u0BC1\u0BAA\u0BCD\u0BAA\u0BC1", "\u0B87\u0BB4\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1", "\u092C\u0939 \u0917\u090F"], "abnormal_sea": ["receded", "pulled back", "abnormal", "unusual", "\u092A\u0940\u091B\u0947", "\u0B89\u0BB3\u0BCD\u0BB5\u0BBE\u0B99\u0BCD\u0B95\u0BBF\u0BAF\u0BA4\u0BC1", "\u0D09\u0D7E\u0D35\u0D32\u0D3F\u0D1E\u0D4D\u0D1E\u0D41", "peeche"], "oil_spill": ["oil spill", "oil slick", "tar balls", "oil leak", "\u0924\u0947\u0932 \u0930\u093F\u0938\u093E\u0935", "\u0B8E\u0BA3\u0BCD\u0BA3\u0BC6\u0BAF\u0BCD", "sludge"] }, "PLACES": [["Mumbai", "Maharashtra", 18.94, 72.83, ["bombay", "\u092E\u0941\u0902\u092C\u0908", "juhu", "marine drive", "colaba", "bandra"]], ["Ratnagiri", "Maharashtra", 16.99, 73.3, ["\u0930\u0924\u094D\u0928\u093E\u0917\u093F\u0930\u0940"]], ["Alibag", "Maharashtra", 18.64, 72.87, ["alibaug", "\u0905\u0932\u093F\u092C\u093E\u0917"]], ["Panaji", "Goa", 15.49, 73.83, ["panjim", "goa", "\u0917\u094B\u0935\u093E", "calangute", "baga"]], ["Karwar", "Karnataka", 14.81, 74.13, ["\u0C95\u0CBE\u0CB0\u0CB5\u0CBE\u0CB0"]], ["Udupi", "Karnataka", 13.34, 74.75, ["malpe", "\u0C89\u0CA1\u0CC1\u0CAA\u0CBF"]], ["Mangaluru", "Karnataka", 12.87, 74.84, ["mangalore", "\u0CAE\u0C82\u0C97\u0CB3\u0CC2\u0CB0\u0CC1", "panambur", "ullal"]], ["Kasaragod", "Kerala", 12.5, 74.99, ["\u0D15\u0D3E\u0D38\u0D7C\u0D17\u0D4B\u0D21\u0D4D"]], ["Kozhikode", "Kerala", 11.25, 75.77, ["calicut", "\u0D15\u0D4B\u0D34\u0D3F\u0D15\u0D4D\u0D15\u0D4B\u0D1F\u0D4D"]], ["Kochi", "Kerala", 9.96, 76.24, ["cochin", "ernakulam", "\u0D15\u0D4A\u0D1A\u0D4D\u0D1A\u0D3F", "fort kochi", "chellanam"]], ["Alappuzha", "Kerala", 9.49, 76.32, ["alleppey", "\u0D06\u0D32\u0D2A\u0D4D\u0D2A\u0D41\u0D34"]], ["Kollam", "Kerala", 8.88, 76.59, ["quilon", "\u0D15\u0D4A\u0D32\u0D4D\u0D32\u0D02"]], ["Thiruvananthapuram", "Kerala", 8.48, 76.92, ["trivandrum", "kovalam", "\u0D24\u0D3F\u0D30\u0D41\u0D35\u0D28\u0D28\u0D4D\u0D24\u0D2A\u0D41\u0D30\u0D02", "vizhinjam", "shanghumugham"]], ["Kanyakumari", "Tamil Nadu", 8.08, 77.54, ["kanniyakumari", "cape comorin", "\u0B95\u0BA9\u0BCD\u0BA9\u0BBF\u0BAF\u0BBE\u0B95\u0BC1\u0BAE\u0BB0\u0BBF"]], ["Thoothukudi", "Tamil Nadu", 8.79, 78.13, ["tuticorin", "\u0BA4\u0BC2\u0BA4\u0BCD\u0BA4\u0BC1\u0B95\u0BCD\u0B95\u0BC1\u0B9F\u0BBF"]], ["Rameswaram", "Tamil Nadu", 9.29, 79.31, ["dhanushkodi", "\u0BB0\u0BBE\u0BAE\u0BC7\u0BB8\u0BCD\u0BB5\u0BB0\u0BAE\u0BCD", "pamban"]], ["Nagapattinam", "Tamil Nadu", 10.77, 79.84, ["\u0BA8\u0BBE\u0B95\u0BAA\u0BCD\u0BAA\u0B9F\u0BCD\u0B9F\u0BBF\u0BA9\u0BAE\u0BCD", "velankanni"]], ["Cuddalore", "Tamil Nadu", 11.75, 79.77, ["\u0B95\u0B9F\u0BB2\u0BC2\u0BB0\u0BCD"]], ["Puducherry", "Puducherry", 11.93, 79.83, ["pondicherry", "pondy", "\u0BAA\u0BC1\u0BA4\u0BC1\u0B9A\u0BCD\u0B9A\u0BC7\u0BB0\u0BBF"]], ["Mahabalipuram", "Tamil Nadu", 12.62, 80.19, ["mamallapuram", "\u0BAE\u0BBE\u0BAE\u0BB2\u0BCD\u0BB2\u0BAA\u0BC1\u0BB0\u0BAE\u0BCD"]], ["Chennai", "Tamil Nadu", 13.05, 80.28, ["madras", "\u0B9A\u0BC6\u0BA9\u0BCD\u0BA9\u0BC8", "marina", "besant nagar", "ennore", "kasimedu"]], ["Nellore", "Andhra Pradesh", 14.44, 79.99, ["\u0C28\u0C46\u0C32\u0C4D\u0C32\u0C42\u0C30\u0C41", "mypadu"]], ["Machilipatnam", "Andhra Pradesh", 16.18, 81.13, ["masulipatnam", "\u0C2E\u0C1A\u0C3F\u0C32\u0C40\u0C2A\u0C1F\u0C4D\u0C28\u0C02"]], ["Kakinada", "Andhra Pradesh", 16.99, 82.25, ["\u0C15\u0C3E\u0C15\u0C3F\u0C28\u0C3E\u0C21", "uppada"]], ["Visakhapatnam", "Andhra Pradesh", 17.69, 83.3, ["vizag", "\u0C35\u0C3F\u0C36\u0C3E\u0C16\u0C2A\u0C1F\u0C4D\u0C28\u0C02", "rk beach"]], ["Gopalpur", "Odisha", 19.26, 84.91, ["\u0B17\u0B4B\u0B2A\u0B3E\u0B33\u0B2A\u0B41\u0B30"]], ["Puri", "Odisha", 19.8, 85.83, ["\u0B2A\u0B41\u0B30\u0B40", "\u092A\u0941\u0930\u0940"]], ["Paradip", "Odisha", 20.27, 86.66, ["paradeep", "\u0B2A\u0B3E\u0B30\u0B3E\u0B26\u0B40\u0B2A"]], ["Chandipur", "Odisha", 21.45, 87.02, ["balasore", "balasore coast"]], ["Digha", "West Bengal", 21.63, 87.51, ["\u09A6\u09C0\u0998\u09BE", "\u0926\u0940\u0918\u093E"]], ["Sundarbans", "West Bengal", 21.95, 88.9, ["sagar island", "\u09B8\u09C1\u09A8\u09CD\u09A6\u09B0\u09AC\u09A8", "gangasagar"]], ["Kolkata", "West Bengal", 22.57, 88.36, ["calcutta", "\u0995\u09B2\u0995\u09BE\u09A4\u09BE"]], ["Veraval", "Gujarat", 20.91, 70.37, ["somnath", "\u0935\u0947\u0930\u093E\u0935\u0932"]], ["Porbandar", "Gujarat", 21.64, 69.61, ["\u092A\u094B\u0930\u092C\u0902\u0926\u0930"]], ["Dwarka", "Gujarat", 22.24, 68.97, ["\u0926\u094D\u0935\u093E\u0930\u0915\u093E", "okha"]], ["Mandvi", "Gujarat", 22.83, 69.35, ["kutch", "kachchh", "mundra"]], ["Surat", "Gujarat", 21.17, 72.83, ["dumas", "hazira", "\u0938\u0942\u0930\u0924"]], ["Daman", "Daman and Diu", 20.4, 72.83, ["diu", "\u0926\u092E\u0928"]], ["Port Blair", "Andaman and Nicobar", 11.62, 92.73, ["andaman", "havelock", "neil island", "\u092A\u094B\u0930\u094D\u091F \u092C\u094D\u0932\u0947\u092F\u0930"]], ["Car Nicobar", "Andaman and Nicobar", 9.16, 92.82, ["nicobar", "campbell bay"]], ["Kavaratti", "Lakshadweep", 10.57, 72.64, ["lakshadweep", "agatti", "minicoy"]]], "TEMPLATES": { "tsunami": ["Strong tremor felt in {place}, people talking about a tsunami. Moving to higher ground", "Tsunami sirens near {place}?? Is this a drill or real", "{place} \u092E\u0947\u0902 \u0938\u0941\u0928\u093E\u092E\u0940 \u0915\u0940 \u091A\u0947\u0924\u093E\u0935\u0928\u0940, \u0932\u094B\u0917 \u0918\u0930 \u091B\u094B\u0921\u093C \u0930\u0939\u0947 \u0939\u0948\u0902", "Earthquake then the sea started rising at {place} #tsunami"], "storm_surge": ["Cyclone winds hammering {place}, storm surge water entering the fishing colony", "Storm surge at {place}! Sea water 1 km inland, boats smashed", "{place} \u092E\u0947\u0902 \u091A\u0915\u094D\u0930\u0935\u093E\u0924, \u0938\u092E\u0941\u0926\u094D\u0930 \u0915\u093E \u092A\u093E\u0928\u0940 \u0917\u093E\u0901\u0935 \u092E\u0947\u0902 \u0918\u0941\u0938 \u0917\u092F\u093E\u0964 \u092E\u0926\u0926 \u091A\u093E\u0939\u093F\u090F", "Landfall close to {place}, surge flooding the low lying areas #cyclone", "{place} \u0BAA\u0BC1\u0BAF\u0BB2\u0BCD, \u0B95\u0B9F\u0BB2\u0BCD \u0BA8\u0BC0\u0BB0\u0BCD \u0B8A\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BC1\u0BB3\u0BCD \u0BAA\u0BC1\u0B95\u0BC1\u0BA8\u0BCD\u0BA4\u0BA4\u0BC1"], "high_waves": ["Huge waves at {place} beach today, water splashing over the road", "Rough sea at {place}, fishermen have pulled their boats up. Very high waves", "{place} \u0B95\u0B9F\u0BB1\u0BCD\u0B95\u0BB0\u0BC8\u0BAF\u0BBF\u0BB2\u0BCD \u0BAA\u0BC6\u0BB0\u0BBF\u0BAF \u0B85\u0BB2\u0BC8\u0B95\u0BB3\u0BCD, \u0BAF\u0BBE\u0BB0\u0BC1\u0BAE\u0BCD \u0B95\u0B9F\u0BB2\u0BC1\u0B95\u0BCD\u0B95\u0BC1 \u0B9A\u0BC6\u0BB2\u0BCD\u0BB2 \u0BB5\u0BC7\u0BA3\u0BCD\u0B9F\u0BBE\u0BAE\u0BCD", "Never seen waves this big at {place}! Stay off the beach", "{place} \u092E\u0947\u0902 \u092C\u0939\u0941\u0924 \u090A\u0901\u091A\u0940 \u0932\u0939\u0930\u0947\u0902, \u092C\u0940\u091A \u092A\u0930 \u092E\u0924 \u091C\u093E\u0913"], "swell_surge": ["Kallakkadal at {place} again, sky is clear but the sea came into the houses", "{place} \u0D24\u0D40\u0D30\u0D24\u0D4D\u0D24\u0D4D \u0D15\u0D33\u0D4D\u0D33\u0D15\u0D4D\u0D15\u0D1F\u0D7D, \u0D15\u0D1F\u0D7D \u0D15\u0D2F\u0D31\u0D3F", "Swell surge hitting {place} with no wind at all, weird and scary"], "coastal_flooding": ["Seawater flooding the streets of {place}, knee deep near the market", "Houses near the shore in {place} flooded, families shifting to the school", "{place} \u0D15\u0D1F\u0D7D \u0D35\u0D46\u0D33\u0D4D\u0D33\u0D02 \u0D35\u0D40\u0D1F\u0D41\u0D15\u0D33\u0D3F\u0D7D \u0D15\u0D2F\u0D31\u0D3F", "{place} \u092E\u0947\u0902 \u0938\u092E\u0941\u0926\u094D\u0930 \u0915\u093E \u092A\u093E\u0928\u0940 \u0938\u0921\u093C\u0915\u094B\u0902 \u092A\u0930, \u0918\u0930\u094B\u0902 \u092E\u0947\u0902 \u092A\u093E\u0928\u0940 \u0918\u0941\u0938\u093E"], "coastal_erosion": ["Erosion at {place} has eaten the beach road, two houses collapsed", "{place} \u0D15\u0D1F\u0D32\u0D3E\u0D15\u0D4D\u0D30\u0D2E\u0D23\u0D02 \u0D30\u0D42\u0D15\u0D4D\u0D37\u0D02, \u0D35\u0D40\u0D1F\u0D41\u0D15\u0D7E \u0D24\u0D15\u0D7C\u0D28\u0D4D\u0D28\u0D41", "Sea wall at {place} gave way, erosion getting worse every day"], "rip_current": ["Rip current at {place} beach, lifeguards pulled out two tourists", "Strong undertow at {place}, a swimmer is missing. Please don't swim", "{place} \u092E\u0947\u0902 \u0924\u0947\u091C \u0927\u093E\u0930\u093E, \u0926\u094B \u0932\u094B\u0917 \u092C\u0939 \u0917\u090F"], "abnormal_sea": ["Sea receded far at {place}, people walking on the sea bed collecting fish", "Something strange at {place}, water pulled back suddenly", "{place} \u0B95\u0B9F\u0BB2\u0BCD \u0B89\u0BB3\u0BCD\u0BB5\u0BBE\u0B99\u0BCD\u0B95\u0BBF\u0BAF\u0BA4\u0BC1, \u0BAE\u0B95\u0BCD\u0B95\u0BB3\u0BCD \u0B85\u0B9A\u0BCD\u0B9A\u0BAE\u0BCD"], "oil_spill": ["Oil spill washing up at {place}, black sludge and dead fish", "Tar balls all over {place} beach after the ship accident", "{place} \u092E\u0947\u0902 \u0924\u0947\u0932 \u0930\u093F\u0938\u093E\u0935, \u0924\u091F \u0915\u093E\u0932\u093E \u0939\u094B \u0917\u092F\u093E"] }, "RUMOURS": ["NASA says a 100 feet tsunami will hit {place} tonight, forward this to everyone!!!", "Heard that the government is hiding a huge wave coming to {place}. Share before deleted!!!", "Viral video: sea will swallow {place} tomorrow, astrologer predicted it", "{place} \u092E\u0947\u0902 500 \u092B\u0940\u091F \u0915\u0940 \u0932\u0939\u0930 \u0906\u090F\u0917\u0940, \u0906\u0917\u0947 \u092D\u0947\u091C\u0947\u0902!!!"], "BACKGROUND": ["Beautiful sunset at {place} today", "Evening walk at {place} with family, sea is calm", "Best fish fry in {place}, highly recommend", "Beach cleanup at {place} this Sunday, join us", "Weekend trip to {place}, lovely weather", "Traffic is terrible near {place} because of the festival", "{place} \u092E\u0947\u0902 \u0938\u092E\u0941\u0926\u094D\u0930 \u0915\u093F\u0928\u093E\u0930\u0947 \u0906\u091C \u0905\u091A\u094D\u091B\u093E \u092E\u094C\u0938\u092E \u0939\u0948", "Sea is normal at {place} now, the alert was lifted. Stay safe everyone", "Thanks to the coast guard for rescuing the fishermen near {place}"], "FIRST": ["arun", "meera", "rahul", "fathima", "joseph", "lakshmi", "sanjay", "anita", "vivek", "divya", "kiran", "sneha", "imran", "priya", "suresh", "kavya", "rohan", "nisha", "manoj", "asha"], "SUFFIX": ["_live", "_news", "92", "_coast", "official", "_daily", "_tv", "", "_fisher", "_reports"], "PLATFORMS": ["x", "facebook", "instagram", "youtube"], "DEFAULT_EVENTS": [{ "place": "Paradip", "hazard": "storm_surge", "weight": 4 }, { "place": "Kochi", "hazard": "swell_surge", "weight": 3 }, { "place": "Chennai", "hazard": "high_waves", "weight": 3 }, { "place": "Puri", "hazard": "rip_current", "weight": 1 }, { "place": "Mumbai", "hazard": "coastal_flooding", "weight": 2 }], "REPORT_TEXT": { "storm_surge": ["Sea water came into our street with the cyclone wind, boats damaged at the jetty", "Surge flooding the fishing hamlet, families moving to the cyclone shelter"], "swell_surge": ["Kallakkadal again, waves entered houses even though there is no wind", "Sea came in suddenly on a sunny morning, seawall overtopped"], "high_waves": ["Very high waves crashing on the promenade, water on the road", "Rough sea, waves 3-4 m, fishermen have not gone out"], "rip_current": ["Strong current pulling swimmers out, lifeguards blowing whistles", "Two tourists rescued from rip current near the main beach"], "coastal_flooding": ["High tide water flooding the low lying lanes near the shore", "Knee deep seawater near the market, shops closed"], "coastal_erosion": ["Erosion has taken away the beach road, two houses cracked"], "abnormal_sea": ["The sea pulled back far from the usual line, people walking on exposed sand"], "oil_spill": ["Black oil and tar balls on the beach, dead fish"] }, "DEMO_USERS": [["Ravi Kumar", "citizen@demo.in", "citizen", 0.6], ["Dr. Anjali Menon", "official@demo.in", "official", 0.9], ["Sameer Patil", "analyst@demo.in", "analyst", 0.8], ["Fathima Beevi", "fathima@demo.in", "citizen", 0.75], ["Joseph D'Souza", "joseph@demo.in", "citizen", 0.55], ["Lakshmi Narayanan", "lakshmi@demo.in", "citizen", 0.7], ["Bikash Sahoo", "bikash@demo.in", "citizen", 0.65], ["Arjun Nair", "arjun@demo.in", "citizen", 0.4]], "STOPWORDS": ["a", "about", "all", "also", "an", "and", "any", "are", "as", "at", "aur", "be", "been", "being", "bhi", "but", "by", "can", "cant", "could", "did", "do", "does", "done", "dont", "down", "for", "from", "get", "go", "going", "got", "had", "hai", "hain", "has", "have", "he", "her", "here", "his", "how", "i", "if", "im", "in", "into", "is", "it", "its", "just", "ka", "ke", "ki", "ko", "many", "may", "me", "mein", "might", "more", "most", "much", "my", "near", "no", "not", "now", "of", "on", "one", "or", "our", "out", "over", "par", "please", "se", "she", "should", "so", "some", "such", "than", "that", "the", "their", "them", "then", "there", "these", "they", "this", "those", "to", "today", "too", "two", "up", "very", "was", "we", "were", "what", "when", "where", "which", "who", "whom", "why", "will", "with", "would", "you", "your", "\u0906\u091C", "\u0914\u0930", "\u0915\u093E", "\u0915\u0940", "\u0915\u0947", "\u0915\u094B", "\u0917\u0908", "\u0917\u090F", "\u0917\u092F\u093E", "\u0928\u0939\u0940\u0902", "\u092A\u0930", "\u092C\u0939\u0941\u0924", "\u092E\u0924", "\u092E\u0947\u0902", "\u0930\u0939\u093E", "\u0930\u0939\u0940", "\u0930\u0939\u0947", "\u0932\u094B\u0917", "\u0938\u0947", "\u0939\u0948", "\u0939\u0948\u0902", "\u0B87\u0BB0\u0BC1\u0BA8\u0BCD\u0BA4\u0BC1", "\u0BAE\u0B95\u0BCD\u0B95\u0BB3\u0BCD", "\u0BB5\u0BC7\u0BA3\u0BCD\u0B9F\u0BBE\u0BAE\u0BCD", "\u0D07\u0D28\u0D4D\u0D28\u0D4D"], "NEGATIVE": ["afraid", "bachao", "chaos", "collapsed", "collapsing", "crying", "damage", "damaged", "danger", "dangerous", "dar", "dead", "death", "destroyed", "devastated", "died", "disaster", "drowned", "emergency", "evacuate", "fear", "fleeing", "flooded", "help", "horrible", "injured", "khatra", "loss", "lost", "madad", "missing", "panic", "panicking", "scared", "sos", "stranded", "terrible", "terrified", "trapped", "washed", "worst", "\u0916\u0924\u0930\u093E", "\u0921\u0930", "\u0928\u0941\u0915\u0938\u093E\u0928", "\u092C\u091A\u093E\u0913", "\u092D\u092F\u093E\u0928\u0915", "\u092E\u0926\u0926", "\u09AD\u09AF\u09BC", "\u09B8\u09BE\u09B9\u09BE\u09AF\u09CD\u09AF", "\u0B86\u0BAA\u0BA4\u0BCD\u0BA4\u0BC1", "\u0B89\u0BA4\u0BB5\u0BBF", "\u0BAA\u0BAF\u0BAE\u0BCD", "\u0D05\u0D2A\u0D15\u0D1F\u0D02", "\u0D2D\u0D2F\u0D02", "\u0D38\u0D39\u0D3E\u0D2F\u0D02"], "POSITIVE": ["beautiful", "calm", "cleared", "enjoying", "fine", "good", "great", "improving", "normal", "ok", "okay", "peaceful", "receding", "relief", "reopened", "rescued", "restored", "safe", "surakshit", "thank", "thanks", "\u0936\u093E\u0902\u0924", "\u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924", "\u0B85\u0BAE\u0BC8\u0BA4\u0BBF", "\u0BAA\u0BBE\u0BA4\u0BC1\u0B95\u0BBE\u0BAA\u0BCD\u0BAA\u0BBE\u0B95", "\u0D38\u0D41\u0D30\u0D15\u0D4D\u0D37\u0D3F\u0D24\u0D02"], "URGENT": ["asap", "bachao", "emergency", "evacuate", "help", "hurry", "immediately", "madad", "missing", "now", "rescue", "run", "sos", "stranded", "trapped", "urgent", "\u0924\u0941\u0930\u0902\u0924", "\u092C\u091A\u093E\u0913", "\u092E\u0926\u0926", "\u0B89\u0B9F\u0BA9\u0BC7", "\u0B89\u0BA4\u0BB5\u0BBF", "\u0D09\u0D1F\u0D7B", "\u0D38\u0D39\u0D3E\u0D2F\u0D02"], "RUMOUR_PHRASES": ["forward this", "forward to", "share before", "share this", "whatsapp", "rumour", "rumor", "unconfirmed", "heard that", "i heard", "nasa says", "nasa", "100 feet", "end of the world", "government hiding", "they are hiding", "viral", "they say", "sunte hain", "suna hai", "fake", "hoax", "prediction", "predicted", "astrologer", "100%", "confirmed by sources", "breaking!!!", "\u0906\u0917\u0947 \u092D\u0947\u091C\u0947\u0902", "\u092B\u0949\u0930\u0935\u0930\u094D\u0921"], "LANGUAGE_NAMES": { "en": "English", "hi": "Hindi", "bn": "Bengali", "gu": "Gujarati", "or": "Odia", "ta": "Tamil", "te": "Telugu", "kn": "Kannada", "ml": "Malayalam" }, "SCRIPTS": [["hi", 2304, 2431], ["bn", 2432, 2559], ["gu", 2688, 2815], ["or", 2816, 2943], ["ta", 2944, 3071], ["te", 3072, 3199], ["kn", 3200, 3327], ["ml", 3328, 3455]] };

// supabase/functions/api/engine.js
var CFG = { EPS_KM: 30, MIN_WEIGHT: 3, AUTO_ALERT_SCORE: 12 };
var HOUR = 36e5;
var now = () => Date.now();
var iso = (ms2) => new Date(Math.floor(ms2 / 1e3) * 1e3).toISOString().replace(".000Z", "+00:00");
var ms = (s) => Date.parse(s);
var isAscii = (s) => /^[\x00-\x7f]*$/.test(s);
var reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
function mulberry32(a) {
  return () => {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var R = (rand) => ({
  random: rand,
  uniform: (a, b) => a + (b - a) * rand(),
  int: (a, b) => a + Math.floor(rand() * (b - a + 1)),
  choice: (arr) => arr[Math.floor(rand() * arr.length)],
  weighted: (arr, w) => {
    const tot = w.reduce((x, y) => x + y, 0);
    let r = rand() * tot;
    for (let i = 0; i < arr.length; i++) {
      r -= w[i];
      if (r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  },
  lognorm: (mu, sigma) => {
    const u = 1 - rand(), v = rand();
    return Math.exp(mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
  },
  hex: () => Math.floor(rand() * 2 ** 48).toString(16)
});
function haversine(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180, p1 = lat1 * rad, p2 = lat2 * rad;
  const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(a));
}
var inServiceArea = (lat, lon) => lat >= 5 && lat <= 25.5 && lon >= 66 && lon <= 95;
var GAZ = [];
for (const [name, state, lat, lon, aliases] of D.PLACES) {
  const rec = { name, state, lat, lon };
  for (const t of [name.toLowerCase(), ...aliases.map((a) => a.toLowerCase())]) GAZ.push([t, rec]);
}
GAZ.sort((a, b) => b[0].length - a[0].length);
function findPlace(text) {
  const lowered = ` ${text.toLowerCase()} `;
  for (const [term, rec] of GAZ) {
    if (isAscii(term)) {
      for (const sep of [" ", "#", "@", "(", "\n", ",", "."]) {
        const at = lowered.indexOf(sep + term);
        if (at >= 0) {
          const nxt = lowered[at + 1 + term.length] || " ";
          if (!/\p{L}/u.test(nxt)) return rec;
        }
      }
    } else if (lowered.includes(term)) return rec;
  }
  return null;
}
function nearestPlace(lat, lon, maxKm = 60) {
  let best = null, bd = maxKm;
  for (const [name, state, plat, plon] of D.PLACES) {
    const d = haversine(lat, lon, plat, plon);
    if (d < bd) {
      best = { name, state, lat: plat, lon: plon };
      bd = d;
    }
  }
  return best;
}
var TOKEN_RE = /[a-z0-9]+|[ऀ-෿‌‍]+/g;
var tokenize = (t) => t.toLowerCase().match(TOKEN_RE) || [];
var STOP = new Set(D.STOPWORDS);
var NEG = new Set(D.NEGATIVE);
var POS = new Set(D.POSITIVE);
var URG = new Set(D.URGENT);
var PLACE_TERMS = /* @__PURE__ */ new Set();
for (const [name, , , , aliases] of D.PLACES) for (const t of [name, ...aliases]) tokenize(t).forEach((x) => PLACE_TERMS.add(x));
function detectLanguage(text) {
  const counts = {};
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    for (const [code, lo, hi] of D.SCRIPTS) if (cp >= lo && cp <= hi) {
      counts[code] = (counts[code] || 0) + 1;
      break;
    }
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : "en";
}
var features = (text) => {
  const t = tokenize(text);
  return t.concat(t.slice(1).map((b, i) => `${t[i]}_${b}`));
};
var KW_RE = {};
for (const [label, terms] of Object.entries(D.KEYWORDS))
  KW_RE[label] = terms.map((t) => isAscii(t) ? new RegExp(`(?<![a-z])${reEsc(t)}(?![a-z])`) : t);
function keywordHits(text) {
  const low = text.toLowerCase(), hits = {};
  for (const [label, terms] of Object.entries(KW_RE)) {
    const n = terms.filter((t) => typeof t === "string" ? low.includes(t) : t.test(low)).length;
    if (n) hits[label] = n;
  }
  return hits;
}
var KW_BONUS = 3;
var NB = (() => {
  const classCounts = {}, tokCounts = {}, vocab = /* @__PURE__ */ new Set();
  for (const [text, label] of D.LABELLED) {
    classCounts[label] = (classCounts[label] || 0) + 1;
    tokCounts[label] = tokCounts[label] || {};
    for (const f of features(text)) {
      tokCounts[label][f] = (tokCounts[label][f] || 0) + 1;
      vocab.add(f);
    }
  }
  const labels = Object.keys(classCounts).sort();
  const total = Object.fromEntries(labels.map((c) => [c, Object.values(tokCounts[c]).reduce((a, b) => a + b, 0)]));
  const nDocs = Object.values(classCounts).reduce((a, b) => a + b, 0);
  return { classCounts, tokCounts, vocab, labels, total, nDocs };
})();
function predictProba(text) {
  const feats = features(text).filter((f) => NB.vocab.has(f));
  const hits = keywordHits(text), v = NB.vocab.size, scores = {};
  for (const c of NB.labels) {
    let s = Math.log(NB.classCounts[c] / NB.nDocs);
    const denom = NB.total[c] + v;
    for (const f of feats) s += Math.log(((NB.tokCounts[c][f] || 0) + 1) / denom);
    s += KW_BONUS * (hits[c] || 0);
    scores[c] = s;
  }
  const nHits = Object.values(hits).reduce((a, b) => a + b, 0);
  if (nHits) scores.none -= KW_BONUS * nHits;
  const temp = Math.max(1, Math.sqrt(feats.length || 1));
  const m = Math.max(...Object.values(scores));
  const ex = Object.fromEntries(Object.entries(scores).map(([c, s]) => [c, Math.exp((s - m) / temp)]));
  const z = Object.values(ex).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(ex).map(([c, e]) => [c, e / z]));
}
function sentiment(text) {
  const toks = tokenize(text), low = text.toLowerCase();
  let neg = toks.filter((t) => NEG.has(t)).length + D.NEGATIVE.filter((w) => !isAscii(w) && low.includes(w)).length;
  const pos = toks.filter((t) => POS.has(t)).length + D.POSITIVE.filter((w) => !isAscii(w) && low.includes(w)).length;
  if ((text.match(/!/g) || []).length >= 2) neg += 1;
  if (!neg && !pos) return 0;
  return round((pos - neg) / (pos + neg));
}
function classify(text) {
  const p = predictProba(text);
  let relevance = 1 - (p.none || 0);
  const hz = Object.entries(p).filter(([c]) => c !== "none").sort((a, b) => b[1] - a[1]);
  const [best, bp] = hz[0];
  const conf = bp / Math.max(relevance, 1e-9);
  if (!Object.keys(keywordHits(text)).length && sentiment(text) > 0) relevance *= 0.7;
  if (relevance < 0.5) return ["none", 1 - relevance, relevance];
  return [best, conf, relevance];
}
function urgency(text) {
  const toks = tokenize(text), low = text.toLowerCase();
  const hits = toks.filter((t) => URG.has(t)).length + D.URGENT.filter((w) => !isAscii(w) && low.includes(w)).length;
  const letters = [...text].filter((c) => /[a-zA-Z]/.test(c));
  const caps = letters.length > 15 ? letters.filter((c) => c === c.toUpperCase()).length / letters.length : 0;
  const bangs = Math.min((text.match(/!/g) || []).length, 4);
  return round(Math.min(1, 0.25 * hits + 0.1 * bangs + (caps > 0.6 ? 0.3 : 0)));
}
function misinfo(text, hasLoc) {
  const low = text.toLowerCase();
  let s = 0.3 * D.RUMOUR_PHRASES.filter((p) => low.includes(p)).length;
  if ((text.match(/!/g) || []).length >= 3) s += 0.15;
  if (!hasLoc) s += 0.15;
  if (/\b\d{3,}\s*(feet|ft|metre|meter|m)\b/.test(low)) s += 0.2;
  return round(Math.min(1, s));
}
function keywords(text, limit = 8) {
  const tags = [...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => `#${m[1].toLowerCase()}`);
  const toks = tokenize(text).filter((t) => !STOP.has(t) && !PLACE_TERMS.has(t) && t.length > 2 && !/^\d+$/.test(t));
  return [.../* @__PURE__ */ new Set([...tags, ...toks])].slice(0, limit);
}
function analyse(text, lat = null, lon = null) {
  const [hazard, conf, relevance] = classify(text);
  let place = findPlace(text);
  if (!place && lat != null && lon != null) place = nearestPlace(lat, lon);
  if (lat == null && place) {
    lat = place.lat;
    lon = place.lon;
  }
  return {
    language: detectLanguage(text),
    hazard_type: hazard,
    confidence: round(conf),
    relevance: round(relevance),
    sentiment: sentiment(text),
    urgency: urgency(text),
    misinfo_score: misinfo(text, !!place),
    place: place ? place.name : null,
    lat,
    lon,
    keywords: keywords(text)
  };
}
function pickPlace(rng, name) {
  const p = name ? D.PLACES.find((x) => x[0] === name) : rng.choice(D.PLACES);
  return { name: p[0], lat: p[2], lon: p[3] };
}
function generatePosts(n, rng, hoursBack = 0, events = D.DEFAULT_EVENTS) {
  const weights = events.map((e) => e.weight), t0 = now(), out = [];
  for (let i = 0; i < n; i++) {
    const roll = rng.random();
    let geotag = rng.random() < 0.35, place, text;
    if (roll < 0.62) {
      const ev = rng.weighted(events, weights);
      place = pickPlace(rng, ev.place);
      text = rng.choice(D.TEMPLATES[ev.hazard]).replaceAll("{place}", place.name);
    } else if (roll < 0.7) {
      place = pickPlace(rng, rng.choice(events).place);
      text = rng.choice(D.RUMOURS).replaceAll("{place}", place.name);
      geotag = false;
    } else if (roll < 0.78) {
      const hz = rng.choice(Object.keys(D.TEMPLATES));
      place = pickPlace(rng);
      text = rng.choice(D.TEMPLATES[hz]).replaceAll("{place}", place.name);
    } else {
      place = pickPlace(rng);
      text = rng.choice(D.BACKGROUND).replaceAll("{place}", place.name);
    }
    if (rng.random() < 0.25) text += rng.choice([" #OceanAlert", " #StaySafe", " #INCOIS", " #Coast", ""]);
    const ts = hoursBack ? t0 - rng.uniform(0, hoursBack * HOUR) : t0;
    out.push({
      platform: rng.choice(D.PLATFORMS),
      external_id: `sim-${rng.hex()}`,
      author: `@${rng.choice(D.FIRST)}${rng.choice(D.SUFFIX)}${rng.int(1, 99)}`,
      text,
      lat: geotag ? place.lat + rng.uniform(-0.08, 0.08) : null,
      lon: geotag ? place.lon + rng.uniform(-0.08, 0.08) : null,
      likes: Math.floor(rng.lognorm(2.5, 1.3)),
      shares: Math.floor(rng.lognorm(1.2, 1.4)),
      posted_at: iso(ts)
    });
  }
  return out;
}
function analysePost(raw) {
  const text = (raw.text || "").trim();
  if (!text) return null;
  const a = analyse(text, raw.lat ?? null, raw.lon ?? null);
  return {
    platform: raw.platform || "unknown",
    external_id: raw.external_id || null,
    author: raw.author || null,
    text,
    language: a.language,
    hazard_type: a.hazard_type,
    relevance: a.relevance,
    sentiment: a.sentiment,
    urgency: a.urgency,
    misinfo_score: a.misinfo_score,
    place: a.place,
    lat: a.lat,
    lon: a.lon,
    likes: Math.max(0, Math.floor(+raw.likes || 0)),
    shares: Math.max(0, Math.floor(+raw.shares || 0)),
    keywords: a.keywords.join(" "),
    posted_at: raw.posted_at && ms(raw.posted_at) ? iso(ms(raw.posted_at)) : iso(now())
  };
}
function buildPoints(reports, posts, hours) {
  const since = now() - hours * HOUR, pts = [];
  for (const r of reports) {
    if (r.status === "rejected" || ms(r.observed_at) < since) continue;
    const w = r.severity / 3 * (0.5 + (r.credibility ?? 0.4)) * (r.status === "verified" ? 2 : 1);
    pts.push({ kind: "report", lat: r.lat, lon: r.lon, w, hazard: r.hazard_type, verified: r.status === "verified", sent: null, urg: null });
  }
  for (const p of posts) {
    if (ms(p.posted_at) < since || p.hazard_type === "none" || p.relevance < 0.5 || p.lat == null) continue;
    const reach = 1 + Math.log10(1 + p.likes + 2 * p.shares);
    const w = 0.5 * p.relevance * (1 - p.misinfo_score) * reach;
    if (w <= 0.01) continue;
    pts.push({ kind: "post", lat: p.lat, lon: p.lon, w, hazard: p.hazard_type, verified: false, sent: p.sentiment, urg: p.urgency });
  }
  return pts;
}
function aggregate(pts, cell = 0.02) {
  const cells = /* @__PURE__ */ new Map();
  for (const p of pts) {
    const key = `${Math.round(p.lat / cell)}|${Math.round(p.lon / cell)}`;
    let c = cells.get(key);
    if (!c) cells.set(key, c = { latW: 0, lonW: 0, w: 0, hz: {}, reports: 0, posts: 0, verified: 0, sentSum: 0, urgSum: 0, nSent: 0 });
    c.latW += p.lat * p.w;
    c.lonW += p.lon * p.w;
    c.w += p.w;
    c.hz[p.hazard] = (c.hz[p.hazard] || 0) + p.w;
    c[p.kind === "report" ? "reports" : "posts"] += 1;
    if (p.verified) c.verified += 1;
    if (p.sent != null) {
      c.sentSum += p.sent;
      c.urgSum += p.urg;
      c.nSent += 1;
    }
  }
  return [...cells.values()].map((c) => ({ ...c, lat: c.latW / c.w, lon: c.lonW / c.w }));
}
function detectHotspots(points, epsKm = CFG.EPS_KM, minW = CFG.MIN_WEIGHT) {
  const pts = aggregate(points), n = pts.length;
  const nb = pts.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) {
    if (haversine(pts[i].lat, pts[i].lon, pts[j].lat, pts[j].lon) <= epsKm) {
      nb[i].push(j);
      if (i !== j) nb[j].push(i);
    }
  }
  const core = nb.map((ns) => ns.reduce((s, j) => s + pts[j].w, 0) >= minW);
  const label = new Array(n).fill(-1);
  let cid = 0;
  for (let i = 0; i < n; i++) {
    if (label[i] !== -1 || !core[i]) continue;
    const stack = [i];
    label[i] = cid;
    while (stack.length) {
      const k = stack.pop();
      if (!core[k]) continue;
      for (const j of nb[k]) if (label[j] === -1) {
        label[j] = cid;
        stack.push(j);
      }
    }
    cid++;
  }
  const clusters = {};
  label.forEach((c, i) => {
    if (c >= 0) (clusters[c] = clusters[c] || []).push(pts[i]);
  });
  const out = Object.values(clusters).map((m) => {
    const tw = m.reduce((s, x) => s + x.w, 0);
    const lat = m.reduce((s, x) => s + x.lat * x.w, 0) / tw, lon = m.reduce((s, x) => s + x.lon * x.w, 0) / tw;
    const radius = Math.max(5, ...m.map((x) => haversine(lat, lon, x.lat, x.lon)));
    const hz = {};
    m.forEach((x) => Object.entries(x.hz).forEach(([k, v]) => hz[k] = (hz[k] || 0) + v));
    const mix = Object.entries(hz).sort((a, b) => b[1] - a[1]);
    const dominant = mix[0][0];
    const verified = m.reduce((s, x) => s + x.verified, 0), nSent = m.reduce((s, x) => s + x.nSent, 0);
    const level = tw >= CFG.AUTO_ALERT_SCORE * 1.5 && verified ? "alert" : tw >= CFG.AUTO_ALERT_SCORE ? "warning" : "watch";
    const place = nearestPlace(lat, lon, 150);
    return {
      lat: round(lat, 4),
      lon: round(lon, 4),
      radius_km: round(radius, 1),
      score: round(tw, 2),
      level,
      hazard_type: dominant,
      hazard_label: D.HAZARD_TYPES[dominant] || dominant,
      hazard_mix: Object.fromEntries(mix.map(([k, v]) => [k, round(v / tw, 2)])),
      reports: m.reduce((s, x) => s + x.reports, 0),
      verified_reports: verified,
      posts: m.reduce((s, x) => s + x.posts, 0),
      avg_sentiment: nSent ? round(m.reduce((s, x) => s + x.sentSum, 0) / nSent, 2) : null,
      avg_urgency: nSent ? round(m.reduce((s, x) => s + x.urgSum, 0) / nSent, 2) : null,
      place: place?.name || null,
      state: place?.state || null
    };
  });
  return out.sort((a, b) => b.score - a.score);
}
function planAutoAlerts(hotspots, openAlerts) {
  const out = [], open = [...openAlerts];
  for (const h of hotspots) {
    if (h.level === "watch") continue;
    if (open.some((a2) => a2.hazard_type === h.hazard_type && haversine(a2.lat, a2.lon, h.lat, h.lon) <= a2.radius_km + CFG.EPS_KM)) continue;
    const where = h.place || `${h.lat.toFixed(2)}, ${h.lon.toFixed(2)}`;
    const a = {
      hazard_type: h.hazard_type,
      level: h.level,
      title: `${h.hazard_label} near ${where}`,
      message: `${h.reports} citizen reports (${h.verified_reports} verified) and ${h.posts} social media posts indicate ${h.hazard_label.toLowerCase()} around ${where}. Review before issuing.`,
      lat: h.lat,
      lon: h.lon,
      radius_km: Math.max(h.radius_km, 10),
      status: "draft",
      source: "auto",
      score: h.score,
      created_at: iso(now()),
      expires_at: iso(now() + 24 * HOUR)
    };
    out.push(a);
    open.push(a);
  }
  return out;
}
function stats(reports, posts, alertCounts, hours = 24) {
  const since = now() - hours * HOUR;
  reports = reports.filter((r) => ms(r.observed_at) >= since);
  posts = posts.filter((p) => ms(p.posted_at) >= since);
  const rel = posts.filter((p) => p.hazard_type !== "none" && p.relevance >= 0.5);
  const top = /* @__PURE__ */ new Date();
  top.setUTCMinutes(0, 0, 0);
  const nb = Math.min(hours, 168), buckets = [];
  for (let i = nb - 1; i >= 0; i--) buckets.push(top.getTime() - i * HOUR);
  const bucketOf = (s) => {
    const d = new Date(ms(s));
    d.setUTCMinutes(0, 0, 0);
    return d.getTime();
  };
  const count = (arr, f) => arr.reduce((acc, x) => {
    const k = f(x);
    if (k != null) acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
  const tlR = count(reports, (r) => bucketOf(r.observed_at)), tlP = count(rel, (p) => bucketOf(p.posted_at));
  const kw = {};
  rel.forEach((p) => (p.keywords || "").split(" ").filter(Boolean).forEach((k) => kw[k] = (kw[k] || 0) + 1));
  const sent = { distress: 0, neutral: 0, calm: 0 };
  rel.forEach((p) => sent[p.sentiment < -0.2 ? "distress" : p.sentiment > 0.2 ? "calm" : "neutral"]++);
  const sorted = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  return {
    window_hours: hours,
    totals: {
      reports: reports.length,
      verified: reports.filter((r) => r.status === "verified").length,
      pending: reports.filter((r) => r.status === "pending").length,
      posts: posts.length,
      relevant_posts: rel.length,
      possible_rumours: rel.filter((p) => p.misinfo_score >= 0.5).length,
      active_alerts: alertCounts.active || 0,
      draft_alerts: alertCounts.draft || 0
    },
    by_hazard: { reports: count(reports, (r) => r.hazard_type), posts: count(rel, (p) => p.hazard_type) },
    timeline: { hours: buckets.map(iso), reports: buckets.map((b) => tlR[b] || 0), posts: buckets.map((b) => tlP[b] || 0) },
    sentiment: sent,
    languages: Object.fromEntries(sorted(count(rel, (p) => p.language), 20)),
    platforms: Object.fromEntries(sorted(count(rel, (p) => p.platform), 20)),
    top_keywords: sorted(kw, 20),
    top_places: sorted(count([...rel, ...reports], (x) => x.place), 10)
  };
}
var engine = {
  HOUR,
  now,
  iso,
  ms,
  round,
  mulberry32,
  R,
  haversine,
  inServiceArea,
  findPlace,
  nearestPlace,
  analyse,
  generatePosts,
  analysePost,
  buildPoints,
  detectHotspots,
  planAutoAlerts,
  stats
};

// supabase/functions/api/app.ts
var E = engine;
var URL_ = Deno.env.get("SUPABASE_URL");
var SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
var ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
async function secret(name) {
  const env = Deno.env.get(name === "tick_key" ? "OW_TICK_KEY" : "OW_INGEST_KEY");
  return env || await getMeta(name) || "";
}
var DEMO_PASSWORD = "demo1234";
var STAFF = ["official", "analyst", "admin"];
var OFFICIALS = ["official", "admin"];
var MEDIA_BUCKET = "ow-media";
var createClient;
var admin;
var anonClient = () => createClient(URL_, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
var HttpError = class extends Error {
  constructor(status, detail) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
};
var fail = (status, detail) => {
  throw new HttpError(status, detail);
};
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ingest-key, x-tick-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};
var json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", ...CORS, ...extra } });
var need = (u) => u ?? fail(401, "Sign in to continue.");
var needStaff = (u) => STAFF.includes(need(u).role) ? u : fail(403, "This action needs an official or analyst account.");
var needOfficial = (u) => OFFICIALS.includes(need(u).role) ? u : fail(403, "Only officials can verify reports or issue alerts.");
var publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, credibility: E.round(u.credibility, 3), created_at: u.created_at });
async function bodyJson(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
function check(res, what = "Database") {
  if (res.error) {
    console.error(what, res.error);
    fail(500, `${what} error: ${res.error.message}`);
  }
  return res.data;
}
var POST_COLS = "id,platform,external_id,author,text,language,hazard_type,relevance,sentiment,urgency,misinfo_score,place,lat,lon,likes,shares,keywords,posted_at";
async function selectAll(build, cap = 2e4) {
  const out = [];
  for (let from = 0; from < cap; from += 1e3) {
    const page = check(await build(from, from + 999));
    out.push(...page);
    if (page.length < 1e3) break;
  }
  return out;
}
var loadPosts = (hours) => selectAll((a, b) => admin.from("ow_social_posts").select(POST_COLS).gte("posted_at", E.iso(E.now() - hours * E.HOUR)).order("posted_at", { ascending: false }).range(a, b));
async function loadReports(hours) {
  const rows = await selectAll((a, b) => admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").gte("observed_at", E.iso(E.now() - hours * E.HOUR)).order("observed_at", { ascending: false }).range(a, b));
  return rows.map((r) => ({ ...r, credibility: r.reporter?.credibility ?? 0.4 }));
}
async function getMeta(key) {
  return check(await admin.from("ow_meta").select("value").eq("key", key).maybeSingle())?.value ?? null;
}
async function setMeta(key, value) {
  check(await admin.from("ow_meta").upsert({ key, value, updated_at: (/* @__PURE__ */ new Date()).toISOString() }));
}
async function expireAlerts() {
  check(await admin.from("ow_alerts").update({ status: "expired" }).in("status", ["active", "draft"]).lt("expires_at", (/* @__PURE__ */ new Date()).toISOString()));
}
async function refreshAutoAlerts() {
  await expireAlerts();
  const [reports, posts, open] = await Promise.all([
    loadReports(24),
    loadPosts(24),
    admin.from("ow_alerts").select("hazard_type,lat,lon,radius_km").in("status", ["draft", "active"]).then((r) => check(r))
  ]);
  const plans = E.planAutoAlerts(E.detectHotspots(E.buildPoints(reports, posts, 24)), open);
  if (plans.length) check(await admin.from("ow_alerts").insert(plans));
  await setMeta("last_refresh", Date.now());
  return plans.length;
}
async function maybeRefresh(minS = 60) {
  const last = await getMeta("last_refresh");
  if (!last || Date.now() - last >= minS * 1e3) return refreshAutoAlerts();
  return 0;
}
async function insertPosts(raws) {
  const rows = raws.map(E.analysePost).filter(Boolean);
  let stored = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const res = await admin.from("ow_social_posts").upsert(rows.slice(i, i + 500), { onConflict: "platform,external_id", ignoreDuplicates: true }).select("id");
    stored += check(res).length;
  }
  return stored;
}
function reportOut(r, staff, reporter) {
  const rep = reporter ?? r.reporter ?? null;
  const out = { ...r, hazard_label: D.HAZARD_TYPES[r.hazard_type] || r.hazard_type };
  delete out.reporter;
  delete out.credibility;
  const nt = r.nlp_hazard_type;
  out.text_agrees = !nt || nt === "none" ? null : nt === r.hazard_type;
  if (staff) out.reporter = { name: rep?.name ?? null, credibility: rep ? E.round(rep.credibility ?? 0, 3) : null };
  else {
    out.reporter = { name: rep?.name ? rep.name.split(" ")[0] : "Anonymous" };
    delete out.user_id;
    delete out.client_id;
  }
  return out;
}
var alertOut = (a) => ({ ...a, hazard_label: D.HAZARD_TYPES[a.hazard_type] || a.hazard_type });
async function ensureDemoUsers() {
  const ids = {};
  const existing = check(await admin.from("ow_profiles").select("id,email"));
  for (const p of existing) ids[p.email] = p.id;
  for (const [name, email, role, cred] of D.DEMO_USERS) {
    if (ids[email]) {
      check(await admin.from("ow_profiles").update({ role, credibility: cred }).eq("id", ids[email]));
      continue;
    }
    let uid;
    const created = await admin.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { name } });
    if (created.error) {
      const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1e3 });
      uid = list.data?.users.find((u) => u.email === email)?.id;
      if (!uid) fail(500, `Could not create demo user ${email}: ${created.error.message}`);
    } else uid = created.data.user.id;
    check(await admin.from("ow_profiles").upsert({ id: uid, name, email, role, credibility: cred }));
    ids[email] = uid;
  }
  return ids;
}
function demoReportRow(rng, hazard, pname, citizens, official, hoursAgo, status) {
  const p = D.PLACES.find((x) => x[0] === pname);
  const lat = p[2] + rng.uniform(-0.12, 0.12), lon = p[3] + rng.uniform(-0.06, 0.06);
  const text = rng.choice(D.REPORT_TEXT[hazard]);
  const a = E.analyse(text, lat, lon);
  const observed = E.now() - hoursAgo * E.HOUR;
  status = status ?? rng.weighted(["pending", "verified", "rejected"], [5, 4, 1]);
  return {
    user_id: rng.choice(citizens),
    hazard_type: hazard,
    severity: rng.int(2, 5),
    description: text,
    lat: E.round(lat, 5),
    lon: E.round(lon, 5),
    place: a.place || pname,
    language: a.language,
    nlp_hazard_type: a.hazard_type,
    nlp_confidence: a.confidence,
    status,
    review_note: { verified: "Confirmed with field team", rejected: "No corroboration" }[status] ?? null,
    verified_by: status !== "pending" ? official : null,
    verified_at: status !== "pending" ? E.iso(observed + 40 * 6e4) : null,
    observed_at: E.iso(observed),
    created_at: E.iso(observed + 12e4)
  };
}
function baselineAlert(official) {
  const t = E.now();
  return {
    hazard_type: "storm_surge",
    level: "alert",
    title: "Storm surge alert for Odisha coast",
    message: "Storm surge of 1\u20131.5 m above astronomical tide likely near Paradip and Jagatsinghpur. Move away from the shoreline and follow district administration instructions.",
    lat: 20.27,
    lon: 86.66,
    radius_km: 60,
    status: "active",
    source: "manual",
    created_by: official,
    created_at: E.iso(t - 5 * E.HOUR),
    issued_at: E.iso(t - 5 * E.HOUR),
    expires_at: E.iso(t + 19 * E.HOUR)
  };
}
async function seedContent(wipe) {
  const ids = await ensureDemoUsers();
  if (wipe) {
    for (const t of ["ow_alerts", "ow_reports", "ow_social_posts"]) check(await admin.from(t).delete().gte("id", 0));
  }
  const rng = E.R(E.mulberry32(Date.now() / 1e3 | 0));
  const citizens = D.DEMO_USERS.filter((u) => u[2] === "citizen").map((u) => ids[u[1]]);
  const official = ids["official@demo.in"];
  const plan = [];
  for (const ev of D.DEFAULT_EVENTS) for (let i = 0; i < ev.weight * 3; i++) plan.push([ev.hazard, ev.place]);
  plan.push(
    ["coastal_erosion", "Kozhikode"],
    ["oil_spill", "Mumbai"],
    ["abnormal_sea", "Nagapattinam"],
    ["high_waves", "Visakhapatnam"],
    ["coastal_erosion", "Kanyakumari"],
    ["high_waves", "Udupi"]
  );
  const reports = plan.map(([hz, pn]) => demoReportRow(rng, hz, pn, citizens, official, rng.uniform(0.2, 34)));
  check(await admin.from("ow_reports").insert(reports));
  const stored = await insertPosts(E.generatePosts(700, rng, 36));
  check(await admin.from("ow_alerts").insert(baselineAlert(official)));
  await setMeta("seeded_at", (/* @__PURE__ */ new Date()).toISOString());
  const drafted = await refreshAutoAlerts();
  return { reports: reports.length, posts: stored, drafted };
}
var SCENARIOS = {
  tsunami: {
    label: "Tsunami signs near Andaman",
    events: [{ place: "Port Blair", hazard: "tsunami", weight: 3 }, { place: "Car Nicobar", hazard: "abnormal_sea", weight: 2 }],
    reports: [
      ["tsunami", "Port Blair", "Strong tremor and then the sea rose fast at the harbour, people running uphill", 5],
      ["abnormal_sea", "Car Nicobar", "The sea pulled back far from the beach after the earthquake", 4],
      ["tsunami", "Port Blair", "Water rushing into the jetty area after the quake, boats lifted", 5]
    ]
  },
  oil: {
    label: "Oil spill off Mangaluru",
    events: [{ place: "Mangaluru", hazard: "oil_spill", weight: 4 }],
    reports: [
      ["oil_spill", "Mangaluru", "Black oil and tar balls on Panambur beach, dead fish", 3],
      ["oil_spill", "Udupi", "Oil sheen on the water near Malpe harbour", 3]
    ]
  }
};
async function runScenario(key) {
  const sc = SCENARIOS[key] ?? fail(404, "Unknown scenario.");
  const rng = E.R(E.mulberry32(Math.random() * 2 ** 31 | 0));
  const posts = E.generatePosts(45, rng, 0.75, sc.events);
  posts.forEach((p) => {
    p.likes *= 3;
    p.shares *= 3;
  });
  const stored = await insertPosts(posts);
  const citizens = check(await admin.from("ow_profiles").select("id").eq("role", "citizen")).map((r) => r.id);
  const rows = sc.reports.map(([hz, pname, text, sev]) => {
    const p = D.PLACES.find((x) => x[0] === pname);
    const lat = p[2] + rng.uniform(-0.05, 0.05), lon = p[3] + rng.uniform(-0.05, 0.05), a = E.analyse(text, lat, lon);
    return {
      user_id: citizens.length ? rng.choice(citizens) : null,
      hazard_type: hz,
      severity: sev,
      description: text,
      lat: E.round(lat, 5),
      lon: E.round(lon, 5),
      place: a.place || pname,
      language: a.language,
      nlp_hazard_type: a.hazard_type,
      nlp_confidence: a.confidence,
      status: "pending",
      observed_at: E.iso(E.now() - rng.uniform(2, 30) * 6e4)
    };
  });
  check(await admin.from("ow_reports").insert(rows));
  const drafted = await refreshAutoAlerts();
  const place = D.PLACES.find((x) => x[0] === sc.events[0].place);
  return { posts: stored, reports: rows.length, drafted, lat: place[2], lon: place[3], label: sc.label };
}
async function tick() {
  const rng = E.R(Math.random);
  const added = await insertPosts(E.generatePosts(rng.int(1, 3), rng));
  const since = E.iso(E.now() - 24 * E.HOUR);
  const { count } = await admin.from("ow_reports").select("id", { count: "exact", head: true }).gte("observed_at", since);
  let topped = 0;
  if ((count ?? 0) < 30) {
    const ids = await ensureDemoUsers();
    const citizens = D.DEMO_USERS.filter((u) => u[2] === "citizen").map((u) => ids[u[1]]);
    const ev = rng.weighted(D.DEFAULT_EVENTS, D.DEFAULT_EVENTS.map((e) => e.weight));
    check(await admin.from("ow_reports").insert(demoReportRow(
      rng,
      ev.hazard,
      ev.place,
      citizens,
      ids["official@demo.in"],
      rng.uniform(0, 0.5),
      rng.weighted(["pending", "verified", "rejected"], [6, 3, 1])
    )));
    topped = 1;
  }
  const active = check(await admin.from("ow_alerts").select("id").eq("status", "active").eq("source", "manual").limit(1));
  const recent = check(await admin.from("ow_alerts").select("id").eq("source", "manual").eq("title", "Storm surge alert for Odisha coast").gte("created_at", E.iso(E.now() - 20 * E.HOUR)).limit(1));
  if (!active.length && !recent.length) {
    const off = check(await admin.from("ow_profiles").select("id").eq("email", "official@demo.in").maybeSingle());
    if (off) check(await admin.from("ow_alerts").insert(baselineAlert(off.id)));
  }
  check(await admin.from("ow_social_posts").delete().lt("posted_at", E.iso(E.now() - 3 * 24 * E.HOUR)));
  check(await admin.from("ow_reports").delete().lt("observed_at", E.iso(E.now() - 30 * 24 * E.HOUR)));
  const drafted = await maybeRefresh(110);
  return { added, topped, drafted };
}
var ROUTES = [];
var route = (method, pattern, fn) => ROUTES.push({ method, re: new RegExp(`^/api${pattern}$`), fn });
route("GET", "/health", () => ({ ok: true, time: E.iso(E.now()) }));
route("GET", "/meta", () => ({
  hazard_types: D.HAZARD_TYPES,
  levels: ["watch", "warning", "alert"],
  languages: D.LANGUAGE_NAMES,
  places: D.PLACES.map(([name, state, lat, lon]) => ({ name, state, lat, lon })),
  live_connectors: { x: false },
  simulated_stream: true,
  backend: "supabase"
}));
async function sessionFor(email, password) {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password });
  if (error || !data.session) fail(401, "Email or password is incorrect.");
  const prof = check(await admin.from("ow_profiles").select("*").eq("id", data.user.id).maybeSingle());
  if (!prof) fail(403, "This account has no OceanWatch profile.");
  return { token: data.session.access_token, refresh_token: data.session.refresh_token, expires_at: data.session.expires_at, user: publicUser(prof) };
}
route("POST", "/auth/register", async ({ req }) => {
  const b = await bodyJson(req);
  const name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
  if (name.length < 2 || name.length > 80) fail(422, "Enter your full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) fail(422, "Enter a valid email address.");
  if (pw.length < 8 || pw.length > 128) fail(422, "Use a password of at least 8 characters.");
  const created = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true, user_metadata: { name } });
  if (created.error) fail(409, "An account with this email already exists. Sign in instead.");
  check(await admin.from("ow_profiles").insert({ id: created.data.user.id, name, email, role: "citizen", credibility: 0.5 }));
  return new Response(JSON.stringify(await sessionFor(email, pw)), { status: 201, headers: { "Content-Type": "application/json", ...CORS } });
});
route("POST", "/auth/login", async ({ req }) => {
  const b = await bodyJson(req);
  return sessionFor(String(b.email || "").trim().toLowerCase(), String(b.password || ""));
});
route("POST", "/auth/refresh", async ({ req }) => {
  const b = await bodyJson(req);
  const { data, error } = await anonClient().auth.refreshSession({ refresh_token: String(b.refresh_token || "") });
  if (error || !data.session) fail(401, "Your session has ended. Sign in again.");
  return { token: data.session.access_token, refresh_token: data.session.refresh_token, expires_at: data.session.expires_at };
});
route("POST", "/auth/logout", async ({ token, user }) => {
  need(await user());
  try {
    await admin.auth.admin.signOut(token);
  } catch {
  }
  return { ok: true };
});
route("GET", "/auth/me", async ({ user }) => publicUser(need(await user())));
route("POST", "/reports", async ({ req, user }) => {
  const u = need(await user());
  const ct = req.headers.get("content-type") || "";
  const form = ct.includes("multipart/form-data") ? await req.formData() : null;
  const b = form ? null : await bodyJson(req);
  const f = (k) => form ? form.get(k) : b[k];
  const hazard = String(f("hazard_type") || ""), severity = parseInt(f("severity"), 10);
  const lat = parseFloat(f("lat")), lon = parseFloat(f("lon"));
  if (!D.HAZARD_TYPES[hazard]) fail(422, `Choose a hazard type from: ${Object.keys(D.HAZARD_TYPES).join(", ")}`);
  if (!(severity >= 1 && severity <= 5)) fail(422, "Severity must be between 1 and 5.");
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !E.inServiceArea(lat, lon)) fail(422, "This location is outside the Indian coastal service area. Check the map pin.");
  const clientId = f("client_id") ? String(f("client_id")).slice(0, 64) : null;
  if (clientId) {
    const ex = check(await admin.from("ow_reports").select("*").eq("client_id", clientId).maybeSingle());
    if (ex) return reportOut(ex, false, u);
  }
  let observed = E.iso(E.now());
  const oa = f("observed_at");
  if (oa && E.ms(String(oa)) && E.ms(String(oa)) <= E.now() + 5 * 6e4) observed = E.iso(E.ms(String(oa)));
  const desc = String(f("description") || "").trim().slice(0, 2e3);
  let media_url = null, media_type = null;
  const media = f("media");
  if (media && typeof media !== "string" && media.size) {
    media_type = media.type || "application/octet-stream";
    if (!/^(image|video)\//.test(media_type)) fail(422, "Attach a photo or a video file.");
    if (media.size > 8 * 1024 * 1024) fail(413, "Attachments must be under 8 MB.");
    const ext = (media.name?.split(".").pop() || media_type.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 5).toLowerCase() || "bin";
    const path = `${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
    check(await admin.storage.from(MEDIA_BUCKET).upload(path, media, { contentType: media_type, upsert: false }), "Storage");
    media_url = admin.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const a = desc ? E.analyse(desc, lat, lon) : null;
  const row = {
    user_id: u.id,
    client_id: clientId,
    hazard_type: hazard,
    severity,
    description: desc,
    lat,
    lon,
    place: a?.place || E.nearestPlace(lat, lon)?.name || null,
    media_url,
    media_type,
    language: a?.language ?? null,
    nlp_hazard_type: a?.hazard_type ?? null,
    nlp_confidence: a?.confidence ?? null,
    observed_at: observed
  };
  const ins = await admin.from("ow_reports").insert(row).select("*").single();
  if (ins.error?.code === "23505" && clientId) {
    const ex = check(await admin.from("ow_reports").select("*").eq("client_id", clientId).single());
    return reportOut(ex, false, u);
  }
  const r = check(ins);
  await maybeRefresh(10);
  return new Response(JSON.stringify(reportOut(r, STAFF.includes(u.role), u)), { status: 201, headers: { "Content-Type": "application/json", ...CORS } });
});
route("GET", "/reports", async ({ url, user }) => {
  const q = url.searchParams, u = await user();
  const hours = Math.min(Math.max(+(q.get("hours") || 48), 0.1), 720), status = q.get("status"), hz = q.get("hazard_type");
  const mine = q.get("mine") === "true", staff = !!u && STAFF.includes(u.role);
  if (mine) need(u);
  let qb = admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").gte("observed_at", E.iso(E.now() - hours * E.HOUR)).order("observed_at", { ascending: false }).limit(Math.min(+(q.get("limit") || 500), 1e3));
  if (status) qb = qb.eq("status", status);
  else if (!staff && !mine) qb = qb.neq("status", "rejected");
  if (hz) qb = qb.eq("hazard_type", hz);
  if (mine) qb = qb.eq("user_id", u.id);
  return check(await qb).map((r) => reportOut(r, staff));
});
route("GET", "/reports/(\\d+)", async ({ m, user }) => {
  const u = await user();
  const r = check(await admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").eq("id", +m[1]).maybeSingle());
  return reportOut(r ?? fail(404, "Report not found."), !!u && STAFF.includes(u.role));
});
route("POST", "/reports/(\\d+)/review", async ({ req, m, user }) => {
  const u = needOfficial(await user());
  const b = await bodyJson(req);
  if (!["verified", "rejected"].includes(b.status)) fail(422, "Status must be verified or rejected.");
  const r = check(await admin.from("ow_reports").select("*").eq("id", +m[1]).maybeSingle()) ?? fail(404, "Report not found.");
  if (r.user_id && r.status !== b.status) {
    let delta = b.status === "verified" ? 0.05 : -0.1;
    if (r.status === "verified") delta -= 0.05;
    else if (r.status === "rejected") delta += 0.1;
    const rep = check(await admin.from("ow_profiles").select("credibility").eq("id", r.user_id).maybeSingle());
    if (rep) check(await admin.from("ow_profiles").update({ credibility: Math.min(1, Math.max(0.05, rep.credibility + delta)) }).eq("id", r.user_id));
  }
  const upd = check(await admin.from("ow_reports").update({ status: b.status, review_note: b.note ? String(b.note).slice(0, 500) : null, verified_by: u.id, verified_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", r.id).select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").single());
  await refreshAutoAlerts();
  return reportOut(upd, true);
});
route("GET", "/social/posts", async ({ url }) => {
  const q = url.searchParams;
  const hours = Math.min(Math.max(+(q.get("hours") || 24), 0.1), 720);
  const minRel = q.has("min_relevance") ? +q.get("min_relevance") : 0.5;
  let qb = admin.from("ow_social_posts").select(POST_COLS).gte("posted_at", E.iso(E.now() - hours * E.HOUR)).gte("relevance", minRel).order("posted_at", { ascending: false }).limit(Math.min(+(q.get("limit") || 100), 2e3));
  if (minRel > 0) qb = qb.neq("hazard_type", "none");
  if (q.get("hazard_type")) qb = qb.eq("hazard_type", q.get("hazard_type"));
  if (q.get("rumours_only") === "true") qb = qb.gte("misinfo_score", 0.5);
  if (q.get("place")) qb = qb.eq("place", q.get("place"));
  return check(await qb).map((p) => ({ ...p, hazard_label: D.HAZARD_TYPES[p.hazard_type] || "Not a hazard", keywords: (p.keywords || "").split(" ").filter(Boolean) }));
});
route("POST", "/social/ingest", async ({ req, user }) => {
  const key = req.headers.get("x-ingest-key"), expected = await secret("ingest_key");
  if (!(expected && key === expected)) needStaff(await user());
  const arr = await bodyJson(req);
  if (!Array.isArray(arr) || arr.length > 1e3) fail(422, "Send a JSON array of up to 1000 posts.");
  const stored = await insertPosts(arr);
  if (stored) await maybeRefresh(60);
  return { received: arr.length, stored };
});
route("POST", "/social/simulate", async ({ url, user }) => {
  needStaff(await user());
  const n = Math.min(Math.max(+(url.searchParams.get("count") || 25), 1), 500);
  const stored = await insertPosts(E.generatePosts(n, E.R(Math.random)));
  await refreshAutoAlerts();
  return { stored };
});
route("POST", "/social/analyse", async ({ req }) => {
  const text = String((await bodyJson(req)).text || "").slice(0, 5e3);
  if (!text.trim()) fail(422, "Send some text to analyse.");
  const a = E.analyse(text);
  return { ...a, hazard_label: D.HAZARD_TYPES[a.hazard_type] || "Not a hazard", language_name: D.LANGUAGE_NAMES[a.language] || a.language };
});
var hoursOf = (url, def = 24) => Math.min(Math.max(+(url.searchParams.get("hours") || def), 1), 168);
route("GET", "/hotspots", async ({ url }) => {
  const h = hoursOf(url);
  const [reports, posts] = await Promise.all([loadReports(h), loadPosts(h)]);
  return E.detectHotspots(E.buildPoints(reports, posts, h), +(url.searchParams.get("eps_km") || CFG.EPS_KM));
});
route("GET", "/stats", async ({ url }) => {
  const h = hoursOf(url);
  const [reports, posts, al] = await Promise.all([
    loadReports(h),
    loadPosts(h),
    admin.from("ow_alerts").select("status").in("status", ["active", "draft"]).then((r) => check(r))
  ]);
  const counts = al.reduce((acc, a) => (acc[a.status] = (acc[a.status] || 0) + 1, acc), {});
  return E.stats(reports, posts, counts, h);
});
route("GET", "/heatmap", async ({ url }) => {
  const h = hoursOf(url);
  const [reports, posts] = await Promise.all([loadReports(h), loadPosts(h)]);
  return E.buildPoints(reports, posts, h).map((p) => [p.lat, p.lon, E.round(Math.min(1, p.w / 3))]);
});
route("GET", "/alerts", async ({ url, user }) => {
  await expireAlerts();
  const u = await user(), staff = !!u && STAFF.includes(u.role), status = url.searchParams.get("status");
  let rows;
  if (!staff) rows = check(await admin.from("ow_alerts").select("*").eq("status", "active").order("issued_at", { ascending: false }));
  else if (status) rows = check(await admin.from("ow_alerts").select("*").eq("status", status).order("created_at", { ascending: false }).limit(200));
  else {
    rows = check(await admin.from("ow_alerts").select("*").in("status", ["draft", "active"]).order("created_at", { ascending: false }));
    rows.sort((a, b) => (a.status === "draft" ? 0 : 1) - (b.status === "draft" ? 0 : 1));
  }
  return rows.map(alertOut);
});
route("POST", "/alerts", async ({ req, user }) => {
  const u = needOfficial(await user());
  const b = await bodyJson(req);
  if (!D.HAZARD_TYPES[b.hazard_type]) fail(422, "Unknown hazard type");
  if (!["watch", "warning", "alert"].includes(b.level)) fail(422, "Choose a level.");
  const title = String(b.title || "").trim(), message = String(b.message || "").trim();
  if (title.length < 4 || title.length > 140) fail(422, "Give the alert a title of 4 to 140 characters.");
  if (message.length < 10 || message.length > 1e3) fail(422, "Write a message of 10 to 1000 characters for the public.");
  const radius = +b.radius_km, lat = +b.lat, lon = +b.lon;
  if (!(radius > 0 && radius <= 500)) fail(422, "Radius must be between 1 and 500 km.");
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) fail(422, "Choose where the alert is centred.");
  const t = E.now(), hrs = Math.min(Math.max(+b.hours_valid || 24, 1), 168);
  const row = {
    hazard_type: b.hazard_type,
    level: b.level,
    title,
    message,
    lat,
    lon,
    radius_km: radius,
    status: b.issue_now ? "active" : "draft",
    source: "manual",
    created_by: u.id,
    created_at: E.iso(t),
    issued_at: b.issue_now ? E.iso(t) : null,
    expires_at: E.iso(t + hrs * E.HOUR)
  };
  return new Response(JSON.stringify(alertOut(check(await admin.from("ow_alerts").insert(row).select("*").single()))), { status: 201, headers: { "Content-Type": "application/json", ...CORS } });
});
route("POST", "/alerts/(\\d+)/(issue|cancel)", async ({ m, user }) => {
  const u = needOfficial(await user());
  const a = check(await admin.from("ow_alerts").select("*").eq("id", +m[1]).maybeSingle()) ?? fail(404, "Alert not found.");
  let patch;
  if (m[2] === "issue") {
    if (a.status !== "draft") fail(409, "Only draft alerts can be issued.");
    patch = { status: "active", issued_at: (/* @__PURE__ */ new Date()).toISOString(), created_by: a.created_by ?? u.id };
  } else patch = { status: "cancelled" };
  return alertOut(check(await admin.from("ow_alerts").update(patch).eq("id", a.id).select("*").single()));
});
var EXPORT_COLS = ["id", "hazard_type", "severity", "status", "lat", "lon", "place", "description", "observed_at", "created_at", "nlp_hazard_type", "nlp_confidence", "reporter_name", "reporter_credibility"];
async function exportRows(url) {
  const h = Math.min(Math.max(+(url.searchParams.get("hours") || 168), 1), 8760);
  const rows = await selectAll((a, b) => admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").gte("observed_at", E.iso(E.now() - h * E.HOUR)).order("observed_at").range(a, b));
  return rows.map((r) => ({ ...r, reporter_name: r.reporter?.name ?? "", reporter_credibility: r.reporter ? E.round(r.reporter.credibility, 3) : "" }));
}
route("GET", "/export/reports\\.csv", async ({ url, user }) => {
  needStaff(await user());
  const cell = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [EXPORT_COLS.join(","), ...(await exportRows(url)).map((r) => EXPORT_COLS.map((c) => cell(r[c])).join(","))];
  return new Response(lines.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=oceanwatch-reports.csv", ...CORS } });
});
route("GET", "/export/reports\\.geojson", async ({ url, user }) => {
  needStaff(await user());
  const fc = { type: "FeatureCollection", features: (await exportRows(url)).map((r) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [r.lon, r.lat] },
    properties: Object.fromEntries(EXPORT_COLS.filter((c) => c !== "lat" && c !== "lon").map((c) => [c, r[c] ?? null]))
  })) };
  return new Response(JSON.stringify(fc), { headers: { "Content-Type": "application/geo+json", "Content-Disposition": "attachment; filename=oceanwatch-reports.geojson", ...CORS } });
});
route("GET", "/demo/scenarios", () => Object.fromEntries(Object.entries(SCENARIOS).map(([k, v]) => [k, v.label])));
route("POST", "/demo/scenario/(\\w+)", async ({ m }) => {
  const key = m[1];
  if (!SCENARIOS[key]) fail(404, "Unknown scenario.");
  const last = await getMeta(`scenario_${key}`);
  if (last && Date.now() - last < 45e3) fail(429, "This scenario ran less than a minute ago. Try again shortly.");
  await setMeta(`scenario_${key}`, Date.now());
  return runScenario(key);
});
route("POST", "/demo/reset", async ({ user }) => {
  needStaff(await user());
  const last = await getMeta("reset_at");
  if (last && Date.now() - last < 6e4) fail(429, "The demo was reset less than a minute ago.");
  await setMeta("reset_at", Date.now());
  return seedContent(true);
});
async function needTick(req) {
  const expected = await secret("tick_key");
  if (!expected || req.headers.get("x-tick-key") !== expected) fail(401, "Missing or wrong tick key.");
}
route("POST", "/internal/tick", async ({ req }) => {
  await needTick(req);
  return tick();
});
route("POST", "/internal/seed", async ({ req, url }) => {
  await needTick(req);
  const { count } = await admin.from("ow_social_posts").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0 && url.searchParams.get("wipe") !== "true") return { skipped: true, existing_posts: count, users: Object.keys(await ensureDemoUsers()).length };
  return seedContent(url.searchParams.get("wipe") === "true");
});
function start(cc) {
  createClient = cc;
  admin = cc(URL_, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  Deno.serve(handle);
}
async function handle(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/functions\/v1/, "").replace(/\/+$/, "") || "/";
  const auth = req.headers.get("authorization") || "";
  const raw = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  const token = raw && raw !== ANON_KEY && raw.split(".").length === 3 ? raw : null;
  let cached = null;
  const user = () => cached ??= (async () => {
    if (!token) return null;
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return null;
    return check(await admin.from("ow_profiles").select("*").eq("id", data.user.id).maybeSingle());
  })();
  try {
    for (const r of ROUTES) {
      if (r.method !== req.method) continue;
      const m = path.match(r.re);
      if (!m) continue;
      const out = await r.fn({ req, url, m, token, user });
      const res = out instanceof Response ? out : json(out);
      res.headers.set("Cache-Control", "private, no-store");
      return res;
    }
    return json({ detail: "Not found." }, 404);
  } catch (e) {
    if (e instanceof HttpError) return json({ detail: e.detail }, e.status);
    console.error(e);
    return json({ detail: "Something went wrong on the server. Try again." }, 500);
  }
}
export {
  start
};
