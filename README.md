# Controle de Finanças (front)

## Rodar

```bash
npm install
npm run dev
```

Crie um arquivo `.env` com o endereço do back:

```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

O login fica num cookie `HttpOnly` criado pelo back. Por isso o front e o back precisam ser abertos pelo mesmo endereço (os dois em `localhost`, ou os dois no mesmo IP). Abrir o front em `127.0.0.1` com o back em `localhost` impede o login.

## Conferir antes de enviar

```bash
npm run lint
npm test
npm run build
```
