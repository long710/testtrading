const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const FILE = path.join(__dirname, 'dashboard.html');

// SSE clients list
const clients = [];

function broadcast() {
    clients.forEach(res => res.write('data: reload\n\n'));
}

const server = http.createServer((req, res) => {
    if (req.url === '/sse') {
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*'
        });
        res.write('data: connected\n\n');
        clients.push(res);
        req.on('close', () => {
            const i = clients.indexOf(res);
            if (i !== -1) clients.splice(i, 1);
        });
        return;
    }

    fs.readFile(FILE, 'utf8', (err, html) => {
        if (err) {
            res.writeHead(500);
            res.end('Error reading file');
            return;
        }
        // Inject SSE auto-reload script before </body>
        const injected = html.replace('</body>', `
<script>
const __sse = new EventSource('/sse');
__sse.onmessage = e => { if (e.data === 'reload') location.reload(); };
</script>
</body>`);
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(injected);
    });
});

fs.watch(FILE, () => {
    console.log('File changed, reloading...');
    broadcast();
});

server.listen(PORT, () => {
    console.log(`Dev server running at http://localhost:${PORT}`);
});
