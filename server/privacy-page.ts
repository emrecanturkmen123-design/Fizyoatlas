import {ISSUES_URL} from '../app/report-link';
/** Every sentence here describes what the code does today; scripts/validate-site-pages.mjs checks the facts that can be checked. */
export const PRIVACY_TITLE='Gizlilik';
export const PRIVACY_DESCRIPTION='Fizyo Atlas’ta tarayıcında ne durur, sunucuya ne gider ve kayıtlarını nasıl silersin.';
export const PRIVACY_UPDATED='21 Aralık 2026';
export function privacyContent(login:boolean){return `<h1>Gizlilik</h1><p class="scope">Son güncelleme: ${PRIVACY_UPDATED}. Bu metin atlas.fizyoatlas.workers.dev adresindeki site içindir.</p>
<p>${login?'Atlası giriş yapmadan kullanabilirsin. Giriş yapmazsan çalışma kayıtların yalnız kendi tarayıcında durur.':'Atlası kullanmak için hesap gerekmez. Çalışma kayıtların yalnız kendi tarayıcında durur, sunucuya gönderilmez.'} Sitede reklam ve ziyaretçi izleme aracı yoktur.</p>
<h2>Tarayıcında duranlar</h2>
<ul><li>Favorilerin, soru ve kart yanıtların, son 1000 deneme ve zamanları</li><li>Vaka ve ders ilerlemen, yarım kalan testlerin, günlük soru planın</li><li>Defter taslakların</li><li>Panel genişlikleri, renk teması seçimin ve tanıtımı gördüğün bilgisi</li></ul>
<p>Bunlar sen silene kadar kalır. Sayfa yenileme ve yarım kalan taslaklarla ilgili birkaç geçici kayıt ise sekme kapanınca silinir. Site kodu çerez yazmaz.</p>
<p>Çalışmalarım bölümündeki “Soru kayıtlarını sıfırla” düğmesi yanıtlarını ve yarım kalan testlerini siler. Hepsini silmek için tarayıcının ayarlarından bu sitenin verilerini temizle. Ortak bir bilgisayarda kayıtlarını o tarayıcıyı kullanan herkes görebilir.</p>
<h2>Sunucuya gidenler</h2>
<p>Her sitede olduğu gibi, sayfa ve model dosyaları istenirken IP adresin ile tarayıcının gönderdiği teknik bilgiler sunucuya ulaşır. Site ayrıca açık bir oturum olup olmadığını sorar; bu soruda çalışma kaydın bulunmaz.</p>
${login?`<h2>Giriş yaparsan</h2>
<p>Girişi Cloudflare Access yapar; e-posta adresin orada doğrulanır ve oturum için bir çerez kullanılır. Favorilerin, yanıtların, test oturumların, defterin, vaka ve ders ilerlemen Cloudflare’deki veritabanına hesap numaranla yazılır. E-posta adresin bu kayıtlara yazılmaz.</p>
<p>Çalışmalarım bölümündeki “Hesap verilerin” kısmından bu kayıtları indirebilir ya da silebilirsin.</p>`:`<p>Hesapla giriş şu anda kapalıdır. Bu yüzden sunucuda sana ait bir çalışma kaydı oluşmaz.</p>`}
<h2>Barındırma ve günlükler</h2>
<p>Site Cloudflare üzerinde barınır. Cloudflare, istek bilgilerini Türkiye dışındaki sunucularında da işleyebilir. Sunucu kodunun yanıtladığı isteklerin yaklaşık onda biri hata bulmak için günlüğe alınır: oturum sorusu, ${login?'hesap kayıtları, ':''}giriş adresi ve bulunamayan adresler. Günlükte istek adresi, zamanı ve teknik istek bilgileri bulunabilir.</p>
<h2>“Yanlış bilgi bildir” bağlantısı</h2>
<p>Bağlantıya dokununca GitHub yeni sekmede açılır. İlgili kartın, sorunun ya da dersin adı ve bulunduğun sayfanın adresi bu bağlantıyla GitHub’a gider. Metni göndermek için GitHub hesabı gerekir. Gönderdiğin bildirim, GitHub kullanıcı adınla birlikte herkese açık görünür; kişisel bilgi ya da hasta bilgisi yazma.</p>
<h2>Başka sitelere bağlantılar</h2>
<p>Kaynak bağlantıları başka sitelere gider; orada o sitenin kuralları geçerlidir. Giriş adresindeki bilgi sayfasında, atlasın <strong>chatgpt.site</strong> üzerindeki önceki sürümüne de bir bağlantı vardır. O sürüm bu siteden ayrıdır: oradaki hesap kayıtları buraya taşınmadı ve buradan görülemez ya da silinemez.</p>
<h2>Soru ve istekler</h2>
<p>Gizlilikle ilgili sorunu <a href="${ISSUES_URL}" target="_blank" rel="noopener noreferrer">GitHub’da bildirim açarak</a> yazabilirsin. Bildirimler herkese açıktır; kişisel bilgi ekleme.</p>
<a class="action" href="/">Atlası aç</a>`;}
