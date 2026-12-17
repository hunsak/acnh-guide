"""레시피·미술품·화석·K.K. 노래·너굴 마일 업적 데이터를 만듭니다. (원본: npm 'animal-crossing', MIT)

사용법: python3 tools/build_extra.py package/lib/data
"""
import json, sys, os

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), "..")
load = lambda n: json.load(open(os.path.join(src, n), encoding="utf-8"))
items, recipes, creatures, ach = load("Items.json"), load("Recipes.json"), load("Creatures.json"), load("Achievements.json")

KO = {}
for i in items + recipes:
    t = (i.get("translations") or {}).get("kRko")
    if t: KO.setdefault(i["name"].lower(), t)
for c in creatures: KO.setdefault(c["name"].lower(), c["translations"]["kRko"])
KO.update({"10 turnips": "무 10개", "30 turnips": "무 30개", "50,000 bells": "50,000벨", "99,000 bells": "99,000벨"})

SOURCE = {
 "All villagers": "주민 (모든 성격)", "Balloons": "풍선", "Tom Nook": "너굴", "Celeste": "부옥",
 "Cranky villagers": "무뚝뚝 주민", "Peppy villagers": "아이돌 주민", "Kapp'n island bottles": "갑돌 투어 섬 병편지",
 "HHP island bottles": "해피 홈 파라다이스 섬 병편지", "Big Sister villagers": "단순활발 주민", "Lazy villagers": "먹보 주민",
 "Snooty villagers": "성숙 주민", "Smug villagers": "느끼 주민", "Normal villagers": "친절 주민", "Jock villagers": "운동광 주민",
 "Nook Miles Redemption": "너굴 마일 교환", "Niko": "방글 (해피 홈 파라다이스)", "Snowboy": "눈사람", "Pascal": "해탈한",
 "Egg bottles": "이스터 알 병편지", "Egg balloons": "이스터 알 풍선", "Isabelle": "여울", "Cozy Turkey Day DIY": "너굴 상점 레시피 (수확제)",
 "Basic Cooking Recipes": "간단! 쿠킹 레시피", "Be a Chef! DIY Recipes+": "요리 레시피+ (너굴 상점)", "Nook's Cranny": "너굴 상점",
 "Fishing": "낚시", "Test Your DIY Skills": "DIY 레시피+ (너굴 상점)", "Pretty Good Tools Recipes": "언제나 쓸 수 있는 도구 레시피",
 "Wildest Dreams DIY": "너굴 상점 레시피", "DIY for Beginners": "DIY 입문 (너굴 상점)", "Zipper": "토빗 (이스터)",
 "Daisy Mae": "무파니", "Catching a salmon": "연어 낚기", "Turkey Day Recipes": "수확제 레시피",
 "Collecting earth eggs": "흙 알 줍기", "Collecting leaf eggs": "잎 알 줍기", "Collecting sky eggs": "하늘 알 줍기",
 "Collecting stone eggs": "돌 알 줍기", "Collecting water eggs": "물 알 낚기", "Collecting wood eggs": "나무 알 줍기",
 "Catching an anchovy": "멸치 낚기", "Learning all egg outfit DIYs": "알 옷 레시피 전부 배우기", "Jingle": "루돌 (토이 데이)",
 "Blathers": "부엉", "Leif": "늘봉", "Custom Fencing in a Flash": "울타리 레시피 (너굴 마일)", "Jack": "펌킹 (할로윈)",
 "Catching a squid": "오징어 낚기", "Hitting a rock": "바위 두드리기", "Brewster": "마스터", "Catching a horse mackerel": "전갱이 낚기",
 "Catching a barred knifejaw": "돌돔 낚기", "Catching a blue marlin": "청새치 낚기", "Digging up clams": "바지락 캐기",
 "Breaking 100 axes": "도끼 100개 부수기", "Completing bug Critterpedia": "곤충 도감 완성", "Completing fish Critterpedia": "물고기 도감 완성",
 "Helping Gulliver 30 times": "죠니 30번 돕기", "Gold balloon": "금색 풍선 (풍선 300개 후)", "Catching a dab": "가자미 낚기",
 "All villagers (while stung)": "주민 (벌에 쏘였을 때)", "Catching a red snapper": "도미 낚기", "Pavé": "베르리나 (카니발)",
 "Catching a olive flounder": "넙치 낚기", "Catching a sea bass": "농어 낚기", "Harvey": "파니엘", "Cyrus": "리포",
}
SEASON = {"Bunny Day (ready days); Bunny Day": "이스터", "Bunny Day": "이스터", "snowflakes": "눈송이 (12~2월)",
 "Happy Home Paradise": "해피 홈 파라다이스", "ornaments": "오너먼트 (12월 중순~1월 초)", "cherry-blossom petals": "벚꽃잎 (4월 초)",
 "Halloween (ready days); Halloween": "할로윈", "Halloween": "할로윈", "Turkey Day; Turkey Day (shopping days)": "수확제",
 "young spring bamboo": "봄 죽순 (3~5월)", "mushrooms": "버섯 (11월)", "acorns and pine cones": "도토리·솔방울 (9~11월)",
 "maple leaves": "단풍잎 (11월 중순)", "summer shells": "여름 조개 (6~8월)"}
CAT = {"Housewares": "가구", "Equipment": "옷·장비", "Miscellaneous": "소품", "Savory": "요리 (식사)", "Wall-mounted": "벽걸이",
 "Other": "재료·기타", "Sweet": "요리 (디저트)", "Wallpaper": "벽지", "Tools": "도구", "Floors": "바닥", "Rugs": "러그", "Ceiling Decor": "천장"}

def ko(name): return KO.get(name.lower(), name)

rec = []
for r in recipes:
    rec.append([(r.get("translations") or {}).get("kRko") or r["name"], r["name"], CAT.get(r["category"], r["category"]),
        [[ko(m), n] for m, n in r["materials"].items()],
        " · ".join(SOURCE.get(s, s) for s in r["source"]), SEASON.get(r.get("seasonEvent"), "") if r.get("seasonEvent") else "",
        r.get("sell") or 0])
rec.sort(key=lambda x: x[0])

REAL_KO = {"Ophelia": "오필리아", "Liberty Leading the People": "민중을 이끄는 자유의 여신", "Nike of Samothrace": "사모트라케의 니케",
 "Girl with a Pearl Earring": "진주 귀고리를 한 소녀", "The Clothed Maja": "옷을 입은 마하", "David": "다비드상", "Rosetta Stone": "로제타석",
 "The Night Watch": "야경", "Olmec Colossal Head": "올멕 거대 두상", "Discobolus": "원반 던지는 사람", "The Hunters in the Snow": "눈 속의 사냥꾼",
 "Thirty-Six Views of Mount Fuji The Great Wave off Kanagawa": "가나가와 해변의 높은 파도", "Capitoline Wolf": "카피톨리노의 암늑대",
 "Terracotta Army": "병마용", "Isle of the Dead": "죽음의 섬", "The Starry Night": "별이 빛나는 밤", "The Fighting Temeraire": "전함 테메레르",
 "Ajisai Sōkeizu": "수국 쌍계도", "Bust of Nefertiti": "네페르티티 흉상", "Ōtani Oniji the 3rd as Yakko Edobei": "오타니 오니지",
 "Lady with an Ermine": "흰 담비를 안은 여인", "Venus de Milo": "밀로의 비너스", "Vitruvian Man": "비트루비우스적 인간", "Houmuwu Ding": "후모무정",
 "Las Meninas": "시녀들", "The Birth of Venus": "비너스의 탄생", "The Blue Boy": "파란 옷을 입은 소년", "King Kamehameha I": "카메하메하 1세 동상",
 "Mona Lisa": "모나리자", "The Thinker": "생각하는 사람", "Summer": "여름 (아르침볼도)", "Beauty Looking Back": "뒤돌아보는 미인",
 "The Fifer": "피리 부는 소년", "Sunflowers": "해바라기", "The Milkmaid": "우유 따르는 여인",
 'Jōmon Period "Dogū" Figurine Shakōki-dogū': "차광기 토우", "The Gleaners": "이삭 줍는 여인들",
 "A Sunday Afternoon on the Island of La Grande Jatte": "그랑드 자트 섬의 일요일 오후", "Folding Screen of Fūjin and Raijin (R)": "풍신뇌신도 (오른쪽)",
 "Folding Screen of Fūjin and Raijin (L)": "풍신뇌신도 (왼쪽)", "A Bar at the Folies-Bergère": "폴리베르제르의 술집", "Apples and Oranges": "사과와 오렌지",
 "The Sower": "씨 뿌리는 사람"}

art = []
for i in items:
    if i["sourceSheet"] != "Artwork" or i.get("genuine") is False: continue
    has_fake = any(j["sourceSheet"] == "Artwork" and j["name"] == i["name"] and j.get("genuine") is False for j in items)
    art.append([ko(i["name"]), i["name"], i.get("realArtworkTitle") or "", i.get("artist") or "",
                "조각" if "statue" in i["name"] else "그림", has_fake, REAL_KO.get(i.get("realArtworkTitle"), "")])
art.sort(key=lambda x: x[0])

fos = sorted(([ko(i["name"]), i["name"], i.get("fossilGroup") or "", i["sell"]] for i in items if i["sourceSheet"] == "Fossils"), key=lambda x: (x[2], x[0]))

mus = sorted(([ko(i["name"]), i["name"], i.get("source") == ["K.K. concert"]] for i in items if i["sourceSheet"] == "Music" and not i["name"].startswith("Hazure")), key=lambda x: x[0])

ACH = {
 "ChangeSymbol": "섬 깃발과 섬 멜로디를 처음 바꾸기", "ImmigratetoIsland": "너굴 마일리지 프로그램 시작", "DayPlayed": "게임한 날 수 (누적)",
 "CatchFish": "물고기 잡은 수 (누적)", "HowmuchBuyItem": "상점에서 쓴 벨 (누적)", "CelebrateVillagersBithday": "주민 생일 파티 참석 수",
 "DigFossil": "처음 화석 파기", "AttendInsectConvention": "계절마다 곤충채집대회 처음 참가", "FillInsectList": "곤충 종류 모으기",
 "PostMessageBoard": "안내소 게시판에 처음 글 쓰기", "CatchFishContinuously": "놓치지 않고 연속으로 물고기 낚기", "CatchSeminonukegara": "매미 허물 처음 잡기",
 "DigShell": "바지락 캐기", "DrinkCoffee": "마스터 카페에서 커피 마신 날 수", "HowmuchSellKabu": "무를 팔아 번 이익 (누적)",
 "AttendCountdownParty": "새해 카운트다운 참가", "UseMydesignPRO": "마이디자인 PRO 처음 사용", "DIYFurniture": "DIY 가구 제작 수",
 "DIYTool": "DIY 도구 제작 수", "GetSRankonHHA": "해피 홈 아카데미 S 랭크", "CatchSeafood": "해산물 잡은 수 (누적)",
 "ExtendMyHome": "집 증축 횟수", "UpdatePassport": "여권 처음 수정", "HarvestVegetable": "작물 수확 수", "PutFurnitureOutside": "바깥에 가구 처음 놓기",
 "BeStungbyPoisonousInsect": "전갈·타란툴라에 처음 물려 기절", "DonateFake": "가품 미술품 기증 시도", "UseMydesign": "마이디자인 처음 사용",
 "BuyItemRcm": "상점에서 처음 물건 사기", "AttendFishingConvention": "계절마다 낚시대회 처음 참가", "CatchNomi": "주민 벼룩 잡아 주기",
 "PlantFlowerSeed": "꽃씨 심기 (옮겨 심기 제외)", "WaterPlant": "꽃에 물 주기", "JudgeFossil": "부엉에게 화석 감정받기",
 "PlantFruit": "과일 종류별로 심기 (체리·오렌지·배·복숭아·사과·야자)", "BuildFence": "울타리 처음 설치", "RemakeFurniture": "작업대에서 리폼하기",
 "SellShell": "조개껍데기 팔기", "CollectGoldTool": "금 도구 종류별로 들어 보기", "HouseStorageItem": "집 수납에 넣은 아이템 수",
 "SellWeed": "잡초 팔기", "FillCatalog": "카탈로그에 등록한 가구 종류", "HelpGul": "죠니 통신기 고쳐 주기", "FillGyroidList": "토용 종류별로 만져 보기",
 "ReachMyBirthday": "내 생일에 게임하기", "FillRecipeList": "DIY 레시피 모으기", "PlaceFurnitureMyHouse": "집에 가구 놓기",
 "InviteFriend": "내 섬에 놀러 온 다른 플레이어 수", "ModifyIsland": "섬 크리에이터로 길·물·절벽 처음 공사", "FillFishList": "물고기 종류 모으기",
 "TakePicture": "너굴폰 카메라 앱으로 처음 사진 찍기 (캡처 버튼 제외)", "GreetAllVillager": "하루에 모든 주민과 대화한 날 수",
 "VisitAnotherIsland": "다른 플레이어 섬 방문 (마일 여행권 제외)", "ShootDownBalloon": "새총으로 풍선 맞히기", "GotoTotakekeShow": "K.K. 공연 관람 횟수",
 "DropPresentinWater": "풍선 선물이 물에 빠지게 하기", "UseCloset": "옷장에서 처음 옷 갈아입기", "BuyKabu": "무 처음 사기", "CookFood": "요리하기",
 "PayImmigrationCost": "텐트 대출(마일) 갚기", "CatchBeeContinuously": "도망가거나 쏘이지 않고 말벌 5번 연속 잡기", "DigGyroid": "토용 처음 파내기",
 "RepayLoan": "첫 집 대출을 벨로 갚기", "AchieveAppQuest": "너굴 마일+ 과제 달성 수", "BootPhoneBeginner": "너굴폰 10번 열기",
 "FallintoPitfall": "함정 구멍에 처음 빠지기", "DigBell": "반짝이는 땅에서 처음 벨 파내기", "SellFruit": "과일 팔기", "MakePitfall": "함정 씨앗 처음 묻기",
 "SendLetter": "편지 보내기", "FillReactionList": "리액션 배우기", "ReformMyHome": "집 외관 리폼 횟수", "StrikeRock8Times": "바위 하나에서 재료 8개 모두 얻기",
 "StrikeWood": "나무에서 목재 얻기", "SellItemRcm": "상점에 처음 물건 팔기", "VisitKappeiTour": "갑돌 보트 투어 횟수", "FallFurnitureLeaf": "나무를 흔들어 가구 얻기",
 "BuyItemCatalog": "너굴 쇼핑 주문 횟수", "PlantBushSeedling": "관목 심기", "AchieveVillagersQuest": "주민 부탁 들어주기 (분실물 전해 주기 등)",
 "MakePerfectSnowball": "완벽한 눈사람 만들기", "PlantVegetableSeedling": "작물 모종 심기", "JoinRadioGymnastics": "광장 아침 체조 참가한 날 수",
 "BeStungbyWasp": "말벌에 처음 쏘이기", "BootPhone": "너굴폰 1,000번 열기", "PlantTreeSeedling": "묘목 심기 (과일·옮겨 심기 제외)",
 "CatchTrash": "쓰레기(깡통·타이어·장화) 낚기", "BreakTool": "도구 부서뜨리기", "BeFriendwithVillager": "주민과 절친 되기",
 "BuyatTsunekichiShop": "여욱에게서 진품 미술품 사기", "FillSeafoodList": "해산물 종류 모으기", "PrayShootingStar": "별똥별에 소원 빌기",
 "HelpGst": "깨빈의 영혼 조각 찾아 주기", "FillCookingList": "요리 레시피 배우기", "GiveScallopsToSeo": "해탈한에게 가리비 주기", "CatchInsect": "곤충 잡은 수 (누적)",
}
achs = []
for a in sorted(ach, key=lambda a: a["num"]):
    tiers = [[int(t["required"]), int(t["reward"])] for t in a["tiers"].values()]
    achs.append([a["internalName"], ACH[a["internalName"]], tiers])

hdr = "/* 자동 생성 파일 — tools/build_extra.py. 원본: npm 'animal-crossing' (MIT) */\n"
def write(fn, comment, var, data):
    with open(os.path.join(out, fn), "w", encoding="utf-8") as f:
        f.write(hdr + f"/* {comment} */\nconst {var} = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
write("recipes.js", "[이름, 영문명, 분류, [[재료, 개수]], 얻는 곳, 시즌, 판매가]", "RECIPES", rec)
write("collections.js", "미술품 [이름, 영문명, 실제 작품명, 작가, 종류, 가품 있음, 실제 작품 한국어명] / 화석 [이름, 영문명, 그룹, 판매가] / 노래 [이름, 영문명, 콘서트 전용] / 업적 [id, 조건, [[목표, 마일]]]", "ART", art)
with open(os.path.join(out, "collections.js"), "a", encoding="utf-8") as f:
    for var, data in (("FOSSILS", fos), ("SONGS", mus), ("ACHIEVEMENTS", achs)):
        f.write(f"const {var} = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(rec), "recipes,", len(art), "art,", len(fos), "fossils,", len(mus), "songs,", len(achs), "achievements")
print("unmapped sources:", sorted({s for r in recipes for s in r["source"] if s not in SOURCE}))
print("concert-only:", [m[0] for m in mus if m[2]])
print("art with fakes:", sum(a[5] for a in art), "missing ko titles:", [a[2] for a in art if not a[6]])
