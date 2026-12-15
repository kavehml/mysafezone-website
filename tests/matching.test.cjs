const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8');
const context = {};
vm.runInNewContext(source.slice(source.indexOf('const matchTherapists ='), source.indexOf('const matchForm =')) + '\nthis.api = {matchTherapists, availableMatchLanguages, rankMatches};', context);
const {matchTherapists, availableMatchLanguages, rankMatches} = context.api;
const languages = availableMatchLanguages();
assert.equal(languages.includes('other'), false);
assert.equal(languages.includes('Arabic'), false, 'No currently bookable reviewed Arabic matcher profile');
assert.ok(!matchTherapists.some(t => t.id === 16), 'Temporarily unavailable provider excluded');
assert.equal(availableMatchLanguages([{languages:['French']}]).join(','), 'French');
assert.equal(availableMatchLanguages([]).length, 0);
const topics = ['anxiety','depression','stress','relationships','trauma','grief','transitions','newcomer'];
let cases = 0;
for (const language of ['', ...languages, 'Arabic']) {
  for (const age of ['child','teen','adult']) {
    const eligible = matchTherapists.filter(t => (!language || t.languages.includes(language)) && t.ages.includes(age));
    for (let mask = 0; mask < 256; mask++) {
      const selected = topics.filter((_, i) => mask & (1 << i));
      for (const style of ['', 'tools', 'understand', 'listen']) {
        const matches = rankMatches({language, age, topics:selected, style}, () => 0.5);
        assert.equal(matches.length, Math.min(2, eligible.length), `${language}/${age}/${selected}`);
        assert.ok(matches.every(t => (!language || t.languages.includes(language)) && t.ages.includes(age)));
        assert.ok(matches.every(t => t.matched.every(topic => t.topics.includes(topic))));
        if (matches.length > 1) assert.ok(matches[0].score >= matches[1].score);
        cases++;
      }
    }
  }
}
assert.equal(rankMatches({language:'Arabic',age:'adult',topics:['depression'],style:''}).length, 0);
assert.equal(rankMatches({language:'Unsupported',age:'adult',topics:[],style:''}).length, 0);
console.log(`Passed ${cases} language/age/concern/style combinations and source-list checks.`);

const directory = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/team.json'), 'utf8'));
for (const therapist of matchTherapists) {
  const profile = directory.find(t => t.id === therapist.id);
  assert.ok(profile, 'Matcher entry must have an approved directory profile');
  assert.notEqual(profile.onlineBookingAvailable, false);
  assert.equal(therapist.photo, profile.photo, 'Matcher portrait must follow directory');
  assert.ok(fs.existsSync(path.join(__dirname, '..', therapist.photo)));
  assert.equal(therapist.bio, profile.bio);
}
assert.equal(matchTherapists.find(t=>t.id===19).ages.join(','),'adult');
assert.ok(!matchTherapists.some(t=>[8,10,11,20].includes(t.id)), 'Unverified additions stay out pending scope/clearance');

const held = directory.find(t => t.id === 16);
assert.equal(held.onlineBookingAvailable, false);
const teamPage = fs.readFileSync(path.join(__dirname, '../team/index.html'), 'utf8');
assert.ok(teamPage.includes('id="therapist-16"'), 'Profile retained');
assert.ok(!teamPage.includes('href="' + held.janeUrl + '"'), 'Held profile has no direct booking action');
assert.ok(teamPage.includes('Online booking is temporarily unavailable.'));
