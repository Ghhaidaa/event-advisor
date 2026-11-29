'use strict';
/* خادم وهمي يقلّد شكل ردود الواجهات (للاختبار المحلي فقط، لا يُستخدم في الإنتاج). */
const http = require('http');
const assert = require('assert');
const T = 1763600000; // 2025-11-20 تقريبًا
const fake = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const j = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    const p = u.pathname;
    if (p === '/v1/places:searchText' && /displayName/.test(req.headers['x-goog-fieldmask'])) {
      const q = JSON.parse(body).textQuery;
      if (q === 'موسم') return j({ places: [{ id: 'ChIJAAAAAAAAAA', displayName: { text: 'موسم أ' }, formattedAddress: 'جدة', location: { latitude: 21.5, longitude: 39.2 }, userRatingCount: 500 }, { id: 'ChIJBBBBBBBBBB', displayName: { text: 'موسم ب' }, formattedAddress: 'الرياض', location: { latitude: 24.7, longitude: 46.6 }, userRatingCount: 400 }] });
      if (q === 'لا شيء') return j({});
      return j({ places: [
        { id: 'ChIJTEST123456', displayName: { text: 'بوليفارد وورلد' }, formattedAddress: 'حطين، الرياض', location: { latitude: 24.7733, longitude: 46.5985 }, userRatingCount: 50000, rating: 4.3, googleMapsUri: 'https://maps.google.com/?cid=1', websiteUri: 'https://example.sa', addressComponents: [{ longText: 'منطقة الرياض', types: ['administrative_area_level_1', 'political'] }] },
        { id: 'ChIJGATE000003', displayName: { text: 'بوليفارد وورلد - بوابة ٣' }, location: { latitude: 24.775, longitude: 46.60 }, userRatingCount: 30000 }] });
    }
    if (p === '/v1/places:searchText') { assert.ok(req.headers['x-goog-api-key']); return j({ places: [{ id: 'ChIJTEST123456' }] }); }
    if (p === '/v1/places/ChIJTEST123456') return j({ id: 'ChIJTEST123456', displayName: { text: 'مكان اختبار' }, rating: 4.1, userRatingCount: 900, googleMapsUri: 'https://maps.google.com/?cid=1',
      reviews: [{ name: 'places/ChIJTEST123456/reviews/r1', rating: 2, originalText: { text: 'اختبار: الطابور طويل مره' }, publishTime: '2026-11-20T10:00:00Z', authorAttribution: { displayName: 'زائر' }, googleMapsUri: 'https://www.google.com/maps/reviews/r1' },
                { name: 'places/ChIJTEST123456/reviews/r2', rating: 5, text: { text: 'test: great food' }, publishTime: '2026-11-21T10:00:00Z' }] });
    if (p === '/v1/chat/completions') {
      const b = JSON.parse(body);
      assert.strictEqual(req.headers.authorization, 'Bearer aslkey'); assert.strictEqual(b.model, 'saai-sa/ASL-4B-v1');
      assert.deepStrictEqual([b.temperature, b.top_p, b.top_k, b.min_p, b.presence_penalty], [0.7, 0.8, 20, 0, 1.0]); assert.strictEqual(b.chat_template_kwargs.enable_thinking, false);
      if (/افشل/.test(JSON.stringify(b.messages))) return j({ error: { message: 'model loading' } }, 503);
      return j({ model: 'saai-sa/ASL-4B-v1', choices: [{ message: { role: 'assistant', content: '<think>\n\n</think>\n\nهلا، أكثر شكوى هي الزحام.' } }] });
    }
    if (p === '/v1beta/models' && req.method === 'GET') return j({ models: [{ name: 'models/gemini-9-pro-preview', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embed', supportedGenerationMethods: ['embedContent'] }] });
    if (p.startsWith('/v1beta/models/') && p.endsWith(':generateContent')) {
      assert.strictEqual(req.headers['x-goog-api-key'], 'gk');
      if (p.includes('gemini-flash-lite-latest')) return j({ error: { code: 404, message: 'model not found' } }, 404);
      const b = JSON.parse(body); assert.ok(b.contents[0].parts[0].text);
      return j({ candidates: [{ content: { parts: [{ text: 'تمام من جيميناي' }] } }], modelVersion: p.split('/').pop().split(':')[0] });
    }
    if (p === '/search.json' && u.searchParams.get('engine') === 'youtube') return j({ video_results: [{ title: 'جولة في ونتر وندرلاند الرياض', link: 'https://www.youtube.com/watch?v=abcDEF12345' }, { title: 'طبخ كبسة', link: 'https://www.youtube.com/watch?v=zzzzzz99999' }] });
    if (p === '/search.json' && u.searchParams.get('engine') === 'youtube_video' && !u.searchParams.get('next_page_token')) return j({ comments_sorting_token: [{ title: 'Top comments', token: 'top' }, { title: 'Newest first', token: 'newest' }] });
    if (p === '/search.json' && u.searchParams.get('engine') === 'youtube_video') { assert.strictEqual(u.searchParams.get('next_page_token'), 'newest'); return j({ comments: [{ comment_id: 'c1', content: 'الألعاب حلوة بس الطوابير طويلة', published_date: '2 weeks ago', channel: { name: 'زائر' }, extracted_vote_count: 4 }] }); }
    if (p === '/search.json' && u.searchParams.get('engine') === 'google') return j({ organic_results: [
      { link: 'https://x.com/WinterWonderSA', title: 'Winter Wonderland (@WinterWonderSA) / X', snippet: 'الحساب الرسمي #ونتر_وندرلاند' },
      { link: 'https://x.com/someone/status/1', title: 'منشور', snippet: 'رحت #ونتر_وندرلاند والزحمة شديدة عند البوابة ...', date: '3 days ago' },
      { link: 'https://www.reddit.com/r/saudiarabia/comments/abc/winter/', title: 'Reddit', snippet: 'Tickets were too expensive for families' },
      { link: 'https://www.tiktok.com/@winterwonderlandsa', title: 'TikTok', snippet: '' },
      { link: 'https://www.instagram.com/p/xyz/', title: 'post', snippet: '#عابر' }], knowledge_graph: { title: 'Winter Wonderland Riyadh' } });
    if (p === '/v1/messages' && (req.headers.authorization === 'Bearer nocredit' || req.headers['x-api-key'] === 'nocredit')) return j({ type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' } }, 400);
    if (p === '/search.json' && u.searchParams.get('engine') === 'google_maps' && u.searchParams.get('q') === 'منطقة الثلج') return j({ local_results: [{ title: 'ونتر وندرلاند - منطقة الثلج', data_id: '0xsnow:0x1', reviews: 300 }, { title: 'مطعم بعيد', data_id: '0xfar:0x2', reviews: 900 }] });
    if (p === '/search.json' && u.searchParams.get('engine') === 'google_maps' && !u.searchParams.get('ll')) return j({ local_results: [{ title: 'ونتر وندرلاند', address: 'الرياض', place_id: 'ChIJWINTER00001', data_id: '0xabc:0xdef', gps_coordinates: { latitude: 24.7, longitude: 46.7 }, reviews: 12000, rating: 4.2 }] });
    if (p === '/search.json' && u.searchParams.get('engine') === 'google_maps') { assert.ok(u.searchParams.get('ll')); return j({ place_results: { title: 'مكان اختبار', data_id: '0xabc:0xdef' } }); }
    if (p === '/account.json') return j({ plan_name: 'Free Plan', total_searches_left: 240 });
    if (p === '/search.json' && u.searchParams.get('engine') === 'google_maps_reviews') {
      if (u.searchParams.get('data_id') === '0xsnow:0x1') return j({ reviews: [{ review_id: 'snow1', rating: 2, iso_date: '2026-11-25T00:00:00Z', snippet: 'منطقة الثلج زحمة' }] });
      assert.ok(u.searchParams.get('data_id') === '0xabc:0xdef' || u.searchParams.get('place_id'));
      const page2 = !!u.searchParams.get('next_page_token');
      return j({ place_info: { title: 'مكان اختبار', rating: 4.1, reviews: 900 }, reviews: page2
        ? [{ review_id: 's3', rating: 3, iso_date: '2026-11-10T00:00:00Z', snippet: 'test: ok' }]
        : [{ review_id: 's1', rating: 1, iso_date: '2026-11-22T00:00:00Z', snippet: 'translated', extracted_snippet: { original: 'اختبار: البائعين مزعجين' }, user: { name: 'u1' }, link: 'https://maps.google.com/r/s1' },
           { review_id: 's1', rating: 1, iso_date: '2026-11-22T00:00:00Z', snippet: 'duplicate' }],
        serpapi_pagination: page2 ? {} : { next_page_token: 'NEXT' } });
    }
    if (p === '/2/tweets/search/recent' && u.searchParams.get('tweet.fields') === 'entities') {
      const h = t => ({ entities: { hashtags: [{ tag: t }] } });
      return j({ data: [Object.assign({ id: '1' }, h('BLVD')), Object.assign({ id: '2' }, h('blvd')), Object.assign({ id: '3' }, h('BLVD')), Object.assign({ id: '4' }, h('نادر'))] });
    }
    if (p === '/2/tweets/search/recent') {
      assert.match(u.searchParams.get('query'), /-is:retweet/);
      const first = !u.searchParams.get('next_token');
      return j({ data: first ? [{ id: '100', text: 'اختبار: الزحمة شديدة', created_at: '2026-11-25T12:00:00.000Z', author_id: 'a' }, { id: '101', text: 'اختبار: منشور رسمي', created_at: '2026-11-25T12:00:00.000Z', author_id: 'b' }] : [{ id: '102', text: 'test: loved it', created_at: '2026-11-26T12:00:00.000Z', author_id: 'a' }],
        includes: { users: [{ id: 'a', username: 'visitor' }, { id: 'b', username: 'OfficialAcc' }] }, meta: first ? { next_token: 'N2' } : {} });
    }
    if (p === '/2/users/by/username/XDevelopers') return j({ data: { id: '1' } });
    if (p === '/v2/oauth/token/') return j({ access_token: 'tok', expires_in: 7200 });
    if (p === '/v2/research/video/query/') return j({ data: { videos: [{ id: 555, video_description: 'اختبار: فيديو #وسم', create_time: T, username: 'creator', comment_count: 1, like_count: 3 }] }, error: { code: 'ok' } });
    if (p === '/v2/research/video/comment/list/') return j({ data: { comments: [{ id: 9, text: 'اختبار: تعليق', create_time: T, like_count: 1 }] } });
    if (p === '/v1/messages' && req.headers.authorization === 'Bearer xonly') return j({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, 401);
    if (p === '/v1/messages' && JSON.parse(body).tools) {
      const R = 'https://ok.example/page';
      return j({ stop_reason: 'end_turn', content: [
        { type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'x' } },
        { type: 'web_search_tool_result', tool_use_id: 's1', content: [{ type: 'web_search_result', url: R, title: 't' }] },
        { type: 'text', text: 'النتيجة: ' + JSON.stringify({ names: [{ v: 'Boulevard World', url: R }], x: [{ v: '@BlvdWorld', url: R }, { v: '@Fake', url: 'https://not-searched.example' }], tiktok: [{ v: 'blvdworldsa', url: R }], hashtags: [{ v: '#بوليفارد_وورلد', url: R }, { v: 'بدون علامة', url: R }], city: { v: 'الرياض', url: R }, season: { from: '2025-10-10', to: '2026-03-31', url: R }, other_events: [] }) }] });
    }
    if (p === '/v1/messages') return j({ content: [{ type: 'text', text: 'تمام' }], model: 'test-model' });
    j({ error: 'not found ' + p }, 404);
  });
});

module.exports = fake;
