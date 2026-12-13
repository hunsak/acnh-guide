"""npm 패키지 'animal-crossing'(MIT)의 데이터에서 주민·생물 목록을 만들어 js 파일로 저장합니다.

사용법:
  npm pack animal-crossing && tar xzf animal-crossing-*.tgz
  python3 tools/build_data.py package/lib/data
"""
import json, sys, re, os

src = sys.argv[1]
out_dir = os.path.join(os.path.dirname(__file__), "..")

SPECIES = {"Cat": "고양이", "Rabbit": "토끼", "Squirrel": "다람쥐", "Frog": "개구리", "Bear cub": "꼬마곰",
  "Dog": "개", "Duck": "오리", "Mouse": "쥐", "Pig": "돼지", "Horse": "말", "Bear": "곰", "Bird": "새",
  "Penguin": "펭귄", "Sheep": "양", "Elephant": "코끼리", "Deer": "사슴", "Wolf": "늑대", "Ostrich": "타조",
  "Gorilla": "고릴라", "Koala": "코알라", "Eagle": "독수리", "Hamster": "햄스터", "Chicken": "닭",
  "Monkey": "원숭이", "Alligator": "악어", "Anteater": "개미핥기", "Kangaroo": "캥거루", "Goat": "염소",
  "Rhinoceros": "코뿔소", "Tiger": "호랑이", "Hippo": "하마", "Lion": "사자", "Bull": "황소",
  "Octopus": "문어", "Cow": "젖소"}
PERSON = {"Lazy": "먹보", "Jock": "운동광", "Cranky": "무뚝뚝", "Smug": "느끼", "Normal": "친절",
  "Peppy": "아이돌", "Snooty": "성숙", "Big Sister": "단순활발"}
HOBBY = {"Nature": "자연", "Fitness": "운동", "Fashion": "패션", "Play": "놀이", "Education": "교육", "Music": "음악"}
WHERE = {"Sea": "바다", "River": "강", "Pond": "연못", "On the ground": "땅 위", "On trees (any kind)": "나무",
  "Flying near flowers": "꽃 주변 비행", "On palm trees": "야자나무", "On hardwood/cedar trees": "활엽수·침엽수",
  "Flying near water": "물가 비행", "Flying": "비행", "Pier": "부두", "River (clifftop)": "강 (절벽 위)",
  "On tree stumps": "그루터기", "On flowers": "꽃 위", "On rivers/ponds": "강·연못 수면", "River (mouth)": "강 (하구)",
  "Shaking trees (hardwood or cedar only)": "나무 흔들기 (활엽수·침엽수)", "From hitting rocks": "바위 두드리기",
  "On rotten turnips or candy": "썩은 무·사탕 위", "Sea (rainy days)": "바다 (비·눈 오는 날)",
  "Pushing snowballs": "눈덩이 굴리기", "On villagers": "주민 머리 위",
  "Flying near trash (boots, tires, cans, used fountain fireworks) or rotten turnips": "쓰레기·썩은 무 주변",
  "Disguised on shoreline": "해변에 위장", "Underground (dig where noise is loudest)": "땅속 (소리 나는 곳 파기)",
  "Flying near light sources": "불빛 주변 비행", "On white flowers": "흰 꽃 위",
  "Flying near blue/purple/black flowers": "파랑·보라·검정 꽃 주변", "On rocks/bushes": "바위·관목 위",
  "Disguised under trees": "나무 아래 위장", "Shaking trees": "나무 흔들기", "On beach rocks": "해변 바위 위"}
WEATHER = {"Any weather": "", "Any except rain": "비 오면 안 나옴", "Rain only": "비 올 때만"}
SHADOW = {"X-Small": "아주 작음", "Small": "작음", "Medium": "중간", "Large": "큼", "X-Large": "아주 큼",
  "XX-Large": "초대형", "X-Large w/Fin": "아주 큼 + 지느러미", "Long": "가늘고 긺"}
SPEED = {"Stationary": "안 움직임", "Very slow": "아주 느림", "Slow": "느림", "Medium": "보통",
  "Fast": "빠름", "Very fast": "아주 빠름"}
TYPE = {"Fish": "fish", "Insects": "bug", "Sea Creatures": "sea"}

def hours(arr):
    return "".join("1" if h in arr else "0" for h in range(24))

def time_ko(times):
    out = []
    for t in times:
        if t == "All day":
            return "하루 종일"
        m = re.match(r"(\d+)\s*(AM|PM)\s*[–-]\s*(\d+)\s*(AM|PM)", t.replace("\xa0", " "))
        a, ap, b, bp = m.groups()
        conv = lambda h, p: (int(h) % 12) + (12 if p == "PM" else 0)
        out.append(f"{conv(a, ap)}시~{conv(b, bp)}시")
    return ", ".join(out)

def months(arr):
    return sum(1 << (m - 1) for m in arr)

v = json.load(open(os.path.join(src, "Villagers.json"), encoding="utf-8"))
rows = []
for x in v:
    rows.append([
        x["translations"]["kRko"], x["name"], SPECIES[x["species"]], PERSON[x["personality"]],
        "♂" if x["gender"] == "Male" else "♀", x["birthday"], HOBBY.get(x.get("hobby"), ""),
        x["catchphrases"]["kRko"], x["versionAdded"],
    ])
rows.sort(key=lambda r: r[0])

c = json.load(open(os.path.join(src, "Creatures.json"), encoding="utf-8"))
crit = []
for x in c:
    n, s = x["hemispheres"]["north"], x["hemispheres"]["south"]
    crit.append([
        TYPE[x["sourceSheet"]], x["translations"]["kRko"], x["name"], x["sell"],
        WHERE.get(x.get("whereHow"), "바다 속 (잠수)") if x["sourceSheet"] == "Sea Creatures" else WHERE[x["whereHow"]],
        WEATHER.get(x.get("weather"), ""),
        SHADOW.get(x.get("shadow"), "") or SPEED.get(x.get("movementSpeed"), ""),
        months(n["monthsArray"]), months(s["monthsArray"]), hours(n["timeArray"]), time_ko(n["time"]),
    ])
crit.sort(key=lambda r: (r[0], -r[3]))

header = "/* 자동 생성 파일 — tools/build_data.py. 원본: npm 'animal-crossing' (MIT) */\n"
with open(os.path.join(out_dir, "villagers.js"), "w", encoding="utf-8") as f:
    f.write(header + "/* [이름, 영문명, 종, 성격, 성별, 생일(월/일), 취미, 말버릇, 추가 버전] */\n")
    f.write("const VILLAGERS = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n")
with open(os.path.join(out_dir, "critters.js"), "w", encoding="utf-8") as f:
    f.write(header + "/* [종류, 이름, 영문명, 가격, 장소, 날씨, 그림자/속도, 북반구 월(비트), 남반구 월(비트), 출현 시각(24자리), 시간 표기] */\n")
    f.write("const CRITTERS = " + json.dumps(crit, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(rows), "villagers,", len(crit), "critters")
