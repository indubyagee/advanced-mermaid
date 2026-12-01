import assert from 'node:assert/strict';

export async function runEdgeMotionChecks(page) {
	const host = page.locator('#edge-motion-fixture');
	await page.evaluate(() => {
		const diagram = fixture.diagram('flowchart LR\nA slow@--> B fast@--> C plain@--> D\n' +
			'B@{icon: "lucide:star", label: "Local icon"}\nslow@{ animate: true }\nfast@{ animation: fast }');
		diagram.host.id = 'edge-motion-fixture';
		window.edgeMotionProbe = diagram;
	});
	try {
		const fast = host.locator('[data-advanced-mermaid-motion="fast"] > path:not(.pele-marker)');
		const slow = host.locator('[data-advanced-mermaid-motion="slow"] > path:not(.pele-marker)');
		assert.equal(await fast.evaluate(path => getComputedStyle(path).animationDuration), '0.55s');
		assert.equal(await slow.evaluate(path => getComputedStyle(path).animationDuration), '1.4s');
		assert.equal(await host.locator('[data-id="plain"][data-advanced-mermaid-motion]').count(), 0);
		assert.match(await host.locator('.pele-node[data-id="B"]').innerHTML(), /M2 2L4 4/);
		await page.emulateMedia({ reducedMotion: 'reduce' });
		assert.equal(await fast.evaluate(path => getComputedStyle(path).animationName), 'none');
	} finally {
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.evaluate(() => {
			window.edgeMotionProbe.child.unload();
			window.edgeMotionProbe.host.remove();
			delete window.edgeMotionProbe;
		});
	}
}
