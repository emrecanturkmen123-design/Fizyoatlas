import {ISSUES_URL} from '../app/report-link';
/** Every sentence here describes what the code does today; scripts/validate-site-pages.mjs checks the facts that can be checked. */
export const PRIVACY_TITLE='Gizlilik';
export const PRIVACY_DESCRIPTION='Fizyo Atlas’ta tarayıcında ne durur, sunucuya ne gider ve kayıtlarını nasıl silersin.';
export const PRIVACY_UPDATED='26 Aralık 2026';
export const PRIVACY_CONTROLLER='Emre Can Türkmen';
/** The address opened for the site; the only one published. */
export const PRIVACY_CONTACT='fizyoatlas.iletisim@gmail.com';
/** One text for both states: the page is built before the server knows whether the Google keys are set. */
export function privacyContent(){return `<h1>Gizlilik</h1><p class="scope">Son güncelleme: ${PRIVACY_UPDATED}. Bu metin atlas.fizyoatlas.workers.dev adresindeki site içindir.</p>
<p>Atlası kullanmak için hesap gerekmez. Giriş yapmazsan çalışma kayıtların yalnız kendi tarayıcında durur, sunucuya gönderilmez. Sitede reklam ve ziyaretçi izleme aracı yoktur.</p>
<h2>Veri sorumlusu ve iletişim</h2>
<p>Veri sorumlusu: ${PRIVACY_CONTROLLER}. İletişim: <a href="mailto:${PRIVACY_CONTACT}">${PRIVACY_CONTACT}</a></p>
<h2>Tarayıcında duranlar</h2>
<ul><li>Favorilerin, soru ve kart yanıtların, son 1000 deneme ve zamanları</li><li>Vaka ve ders ilerlemen, yarım kalan testlerin, günlük soru planın</li><li>Defter taslakların</li><li>Panel genişlikleri, renk teması seçimin ve tanıtımı gördüğün bilgisi</li><li>Giriş yaptıysan, bu tarayıcıdaki kayıtları hesabına ekleyip eklemediğin</li></ul>
<p>Bunlar sen silene kadar kalır. Sayfa yenileme ve yarım kalan taslaklarla ilgili birkaç geçici kayıt ise sekme kapanınca silinir.</p>
<p>Çalışmalarım bölümündeki “Soru kayıtlarını sıfırla” düğmesi yanıtlarını ve yarım kalan testlerini siler. Hepsini silmek için tarayıcının ayarlarından bu sitenin verilerini temizle. Ortak bir bilgisayarda kayıtlarını o tarayıcıyı kullanan herkes görebilir.</p>
<h2>Çerezler</h2>
<p>Çerez yalnız giriş için kullanılır; izleme ya da reklam çerezi yoktur. Giriş düğmesine basmazsan site çerez yazmaz.</p>
<ul><li><strong>Geçici giriş çerezi:</strong> Google’dan dönen yanıtın senin başlattığın girişe ait olduğunu doğrular. Giriş bitince silinir, en çok 10 dakika geçerlidir.</li><li><strong>Oturum çerezi:</strong> Giriş yaptığını hatırlar. Çıkış yapınca silinir, en çok 30 gün geçerlidir.</li></ul>
<h2>Sunucuya gidenler</h2>
<p>Her sitede olduğu gibi, sayfa ve model dosyaları istenirken IP adresin ile tarayıcının gönderdiği teknik bilgiler sunucuya ulaşır. Site ayrıca açık bir oturum olup olmadığını sorar; bu soruda çalışma kaydın bulunmaz.</p>
<h2>Google ile giriş yaparsan</h2>
<p>Giriş isteğe bağlıdır. Giriş düğmesini görmüyorsan hesapla giriş kapalıdır ve sunucuda sana ait bir çalışma kaydı oluşmaz.</p>
<ul><li><strong>Google’dan gelen bilgi:</strong> Google bize hesabının değişmeyen numarasını ve e-posta adresini gönderir. Yalnız numarayı, kayıtlarını hesabınla eşleştirmek için saklarız. E-posta adresin kaydedilmez. Google şifreni görmeyiz; adını, fotoğrafını ya da başka bir Google verini istemeyiz.</li><li><strong>Hesabında saklananlar:</strong> Favorilerin, yanıtların, test oturumların, defterin, vaka ve ders ilerlemen Cloudflare’deki veritabanına bu numarayla yazılır. Açık oturumlarının başlangıç ve bitiş zamanı da burada durur.</li><li><strong>Paylaşım:</strong> Bu bilgileri başka kimseyle paylaşmayız, reklam için kullanmayız. Google, bu siteye giriş yaptığını bilir; orada <a href="https://policies.google.com/privacy?hl=tr" target="_blank" rel="noopener noreferrer">Google’ın gizlilik kuralları</a> geçerlidir.</li></ul>
<p>Bu tarayıcıdaki eski kayıtların girişte silinmez ve kendiliğinden hesabına aktarılmaz; eklemeyi sen seçersin.</p>
<p>Çalışmalarım bölümündeki “Hesap verilerin” kısmından kayıtlarını indirebilir ya da silebilirsin. Silince hesap numaran, kayıtların ve tüm cihazlardaki oturumların veritabanından kaldırılır. Cloudflare’in veritabanı yedeklerinde en çok 30 gün daha kalabilir. Sitenin Google hesabındaki iznini <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google bağlantıların</a> sayfasından kaldırabilirsin.</p>
<h2>Barındırma ve günlükler</h2>
<p>Site Cloudflare üzerinde barınır. Cloudflare, istek bilgilerini Türkiye dışındaki sunucularında da işleyebilir. Sunucu kodunun yanıtladığı isteklerin yaklaşık onda biri hata bulmak için günlüğe alınır: oturum sorusu, hesap kayıtları, giriş adresleri ve bulunamayan adresler. Günlükte istek adresi, zamanı ve teknik istek bilgileri bulunabilir.</p>
<h2>“Yanlış bilgi bildir” bağlantısı</h2>
<p>Bağlantıya dokununca GitHub yeni sekmede açılır. İlgili kartın, sorunun ya da dersin adı ve bulunduğun sayfanın adresi bu bağlantıyla GitHub’a gider. Metni göndermek için GitHub hesabı gerekir. Gönderdiğin bildirim, GitHub kullanıcı adınla birlikte herkese açık görünür; kişisel bilgi ya da hasta bilgisi yazma.</p>
<h2>Başka sitelere bağlantılar</h2>
<p>Kaynak bağlantıları başka sitelere gider; orada o sitenin kuralları geçerlidir. Hesapla giriş kapalıyken giriş adresinde açılan bilgi sayfasında, atlasın <strong>chatgpt.site</strong> üzerindeki önceki sürümüne de bir bağlantı vardır. O sürüm bu siteden ayrıdır: oradaki hesap kayıtları buraya taşınmadı ve buradan görülemez ya da silinemez.</p>
<h2>Soru ve istekler</h2>
<p>Kayıtlarına erişmek ya da onları sildirmek için <a href="mailto:${PRIVACY_CONTACT}">${PRIVACY_CONTACT}</a> adresine yazabilirsin. Sunucuda e-posta adresin kayıtlı olmadığı için en kısa yol, Çalışmalarım bölümündeki “Hesap verilerin” kısmından kayıtlarını kendin indirmek ya da silmektir.</p>
<p>Diğer soruların için <a href="${ISSUES_URL}" target="_blank" rel="noopener noreferrer">GitHub’da bildirim de açabilirsin</a>. Bildirimler herkese açıktır; kişisel bilgi ekleme.</p>
<a class="action" href="/">Atlası aç</a>`;}
