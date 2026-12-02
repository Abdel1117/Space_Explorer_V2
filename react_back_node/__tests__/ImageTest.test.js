// testGetRoutes.js

const request = require('supertest');
const mongoose = require("mongoose")
const app = require("../index");

describe('Tests pour les routes GET Forum', function () {

    beforeAll(async function () {
        await mongoose.connection.asPromise();
    });

    afterAll(async function () {
        await mongoose.disconnect();
    });


    it('Devrait récupérer tout les sujets ', async function () {
        const response = await request(app).get('/image/getImage');
        expect(response.status).toBe(200);
    });

    it('Devrait renvoyer une page de 20 images au plus avec ?page', async function () {
        const response = await request(app).get('/image/getImage?page=1');
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.images)).toBe(true);
        expect(response.body.images.length).toBeLessThanOrEqual(20);
        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(20);
        expect(response.body.totalPages).toBe(Math.max(1, Math.ceil(response.body.total / 20)));
    });

    it('Devrait ramener une page hors limites à la dernière page', async function () {
        const response = await request(app).get('/image/getImage?page=9999&limit=5');
        expect(response.status).toBe(200);
        expect(response.body.page).toBe(response.body.totalPages);
        expect(response.body.limit).toBe(5);
    });

    it('Devrait borner limit à 50 et ignorer une page invalide', async function () {
        const response = await request(app).get('/image/getImage?page=abc&limit=500');
        expect(response.status).toBe(200);
        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(50);
    });

    it('Devrait récupérer le sujet specifique', async function () {
        const response = await request(app).get('/image/getImageById/65c92eff6fe1d3c37db3a401');
        expect(response.status).toBe(200);
        expect(response.body).toBeInstanceOf(Object);

    });

});
