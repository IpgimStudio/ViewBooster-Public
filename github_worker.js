const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const UserAgent = require('user-agents');

const runInstiz = require('./boosters/instiz');
const runTheqoo = require('./boosters/theqoo');
const runPpomppu = require('./boosters/ppomppu');
const runQuasarzone = require('./boosters/quasarzone');
const runArcalive = require('./boosters/arcalive');
const runDogdrip = require('./boosters/dogdrip');
const runDimitory = require('./boosters/dimitory');
const runEomisae = require('./boosters/eomisae');
const runDealbada = require('./boosters/dealbada');
const runTe31 = require('./boosters/te');
const runZod = require('./boosters/zod');
const runDasaja = require('./boosters/dasaja');
const runDeokjil = require('./boosters/deokjil');
const runFootsell = require('./boosters/footsell');
const runInven = require('./boosters/inven');
const runSelfdating = require('./boosters/selfdating');
const runSlrclub = require('./boosters/slrclub');
const runDvdprime = require('./boosters/dvdprime'); 
const runEtoland = require('./boosters/etoland');
const runDcinside = require('./boosters/dcinside');
const runYgosu = require('./boosters/ygosu');
const axios = require('axios');

const stealth = StealthPlugin();
stealth.enabledEvasions.delete('user-agent-override');
puppeteer.use(stealth);

const boosters = {
    INSTIZ: runInstiz, 
    THEQOO: runTheqoo, 
    PPOMPPU: runPpomppu,
    QUASARZONE: runQuasarzone, 
    ARCALIVE: runArcalive, 
    DOGDRIP: runDogdrip, 
    DIMITORY: runDimitory, 
    EOMISAE: runEomisae, 
    DEALBADA: runDealbada, 
    TE31: runTe31, 
    ZOD: runZod,
    DASAJA: runDasaja, 
    DEOKJIL: runDeokjil,
    FOOTSELL: runFootsell,
    INVEN: runInven,
    SELFDATING: runSelfdating,
    SLRCLUB: runSlrclub,
    DVDPRIME: runDvdprime,
    ETOLAND: runEtoland,
    DCINSIDE: runDcinside, 
     YGOSU: runYgosu,
};

async function start() {
    const targetUrl = process.argv[2];
    const siteType = process.argv[3];
    const totalCount = parseInt(process.argv[4] || "0");
    const userId = process.argv[5] || "UnknownUser"; 
    const delay = parseInt(process.argv[6] || "5", 10);
    const workerId = parseInt(process.env.WORKER_ID || "1");

    if (!targetUrl || totalCount <= 0) {
        console.log(`[${userId}] 실행 조건 미충족. 종료.`);
        process.exit(0);
    }

    let myIterations = Math.floor(totalCount / 20);
    if (workerId <= (totalCount % 20)) {
        myIterations += 1;
    }

    if (myIterations <= 0) {
        console.log(`[${userId}][Worker ${workerId}] 할당량 없음.`);
        process.exit(0);
    }

    console.log(`🚀 [사용자: ${userId}] 워커 ${workerId} 가동 (대상: ${siteType}, 목표: ${myIterations}회)`);

    const launchBrowser = async (retries = 3) => {
        for (let i = 0; i < retries; i++) {
            try {
                return await puppeteer.launch({
                    executablePath: '/usr/bin/google-chrome',
                    headless: "new",
                    timeout: 60000, 
                    args: [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-blink-features=AutomationControlled',
                        '--window-size=1280,800',
                        '--disable-gpu',
                        '--no-first-run',
                        '--js-flags="--max-old-space-size=512"'
                    ]
                });
            } catch (e) {
                console.log(`[${userId}][Retry ${i+1}] 브라우저 실행 실패: ${e.message}`);
                if (i === retries - 1) throw e;
                await new Promise(r => setTimeout(r, 5000));
            }
        }
    };
    
    const browser = await launchBrowser();

    // 1. 루프 시작 전 MongoDB 클라이언트 단 1회 연결 (연결 오버헤드 방지)
    const { MongoClient } = require('mongodb');
    const uri = process.env.MONGODB_URI;
    let dbClient = null;
    let cloudProgressCol = null;

    if (!uri) {
        console.log("[MongoDB 오류] MONGODB_URI 환경변수가 누락되었습니다.");
    } else {
        try {
            dbClient = new MongoClient(uri);
            await dbClient.connect();
            cloudProgressCol = dbClient.db('global_auth_center').collection('cloud_progress');
            console.log(`[MongoDB] 서버 연결 성공`);
        } catch (dbInitErr) {
            console.error(`[MongoDB 연결 실패]: ${dbInitErr.message}`);
        }
    }

    try {
        for (let i = 1; i <= myIterations; i++) {
            try {
                const now = new Date().toLocaleTimeString('ko-KR');
                console.log(`[${now}] [${userId}][W${workerId}] 진행: ${i}/${myIterations}`);

                let context = await browser.createIncognitoBrowserContext().catch(() => browser);
                const page = await (context === browser ? browser.newPage() : context.newPage());
                
                // 💡 [수정됨] 중복 설정 코드 1줄 제거
                page.setDefaultNavigationTimeout(45000);

                // 무작위 UA 대신 신뢰도 높은 최신 Chrome UA 고정 사용 (Stealth 플러그인과 궁합이 좋음)
                await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

                // 우회를 위한 기본 헤더 추가
                await page.setExtraHTTPHeaders({
                    'referer': 'https://www.google.com/',
                    'accept-language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7'
                });

                await page.setRequestInterception(true);
                page.on('request', (req) => {
                    const url = req.url();
                    const type = req.resourceType();
                    const allowedDomains = ['naver.com', 'naver.net', 'daum.net', 'daumcdn.net', 'kakao.com', 'nate.com'];
                    
                    if (allowedDomains.some(domain => url.includes(domain))) return req.continue();

                    // 💡 풋셀 전용 분기 처리: 조회수 트래킹 방해를 막기 위해 image, font 허용
                    if (siteType === 'FOOTSELL') {
                        if (['media'].includes(type) || url.includes('google-analytics') || url.includes('doubleclick') || url.includes('ads')) {
                            return req.abort();
                        }
                        return req.continue();
                    }

                    // 기존 타 사이트 로직 (이미지, 폰트, 미디어 차단)
                    if (['image', 'font', 'media'].includes(type)) return req.abort();
                    req.continue();
                });

                const runBooster = boosters[siteType];
                let isSuccess = false; // 성공 여부 추적

if (runBooster) {
                    const startTime = Date.now();
                    isSuccess = await runBooster(page, targetUrl, (msg) => 
                        console.log(`[${userId}][W${workerId}] ${msg}`)
                    ).then(() => {
                        const elapsed = (Date.now() - startTime) / 1000;
                        if (elapsed < 2.0) {
                            console.log(`[${userId}][W${workerId}] ⚠️ 경고: 완료 속도가 너무 빠릅니다(${elapsed}초). 부스터 파일의 await 누락을 확인하세요.`);
                        }
                        return true;
                    }).catch(e => {
                        console.log(`[${userId}][W${workerId}] ❌ 시도 실패 (DB 제외): ${e.message}`);
                        return false;
                    });
                } else {
                    console.log(`[${userId}][W${workerId}] 미지원 사이트: ${siteType}`);
                    break; 
                }
                
                if (context !== browser) await context.close().catch(() => {});
                else await page.close().catch(() => {});

                // 2. 루프 내부에서는 이미 연결된 컬렉션 객체를 통해 updateOne만 실행
                if (isSuccess && cloudProgressCol) {
                    try {
                        const updateResult = await cloudProgressCol.findOneAndUpdate(
                            { userId: userId, url: targetUrl, siteName: siteType },
                            { $inc: { count: 1 }, $set: { updatedAt: new Date() } },
                            { upsert: true, returnDocument: 'after' }
                        );
                        const currentTotal = updateResult?.count || updateResult?.value?.count || "확인불가";
                        console.log(`[MongoDB 실시간 반영] ✔️ ${siteType} +1 누적 완료! (현재 DB 총합: ${currentTotal}회)`);
                    } catch (dbErr) {
                        console.log(`[MongoDB 기록 실패]: ${dbErr.message}`);
                    }
                } else {
                    console.log(`[${userId}][W${workerId}] ⏭️ 조회 실패로 DB 카운트를 올리지 않았습니다.`);
                }
                await new Promise(r => setTimeout(r, (delay * 1000) + Math.random() * 2000));

            } catch (iterationError) {
                console.error(`[${userId}][W${workerId}] 에러 발생:`, iterationError.message);
                await new Promise(r => setTimeout(r, 5000));
            }
        }
    } catch (e) {
        console.error(`[${userId}][W${workerId}] 치명적 에러:`, e.message);
    } finally {
        if (browser) await browser.close().catch(() => {});
        // 3. 작업 종료 시 DB 연결 해제
        if (dbClient) await dbClient.close().catch(() => {});
        console.log(`🏁 [${userId}][W${workerId}] 작업 완료 및 종료.`);
        process.exit(0);
    }
}

start();