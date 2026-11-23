process.env.AUTH_TOKKEN_CODE = 'test_auth_secret';
process.env.REFRESH_TOKKEN_CODE = 'test_refresh_secret';

const supertest = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const User = require('../Model/userShema');
const { handleRefreshToken } = require('../Controller/refreshTokenController');

jest.mock('../Model/userShema', () => ({ findOne: jest.fn() }));

const USER_ID = '507f1f77bcf86cd799439011';

const signRefreshToken = (payload, options = { expiresIn: '2h' }) =>
    jwt.sign(payload, process.env.REFRESH_TOKKEN_CODE, options);

describe('GET /refreshToken', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cookieParser());
        app.get('/refreshToken', handleRefreshToken);
    });

    beforeEach(() => {
        User.findOne.mockReset();
    });

    it('devrait renvoyer 401 sans cookie jwt', async () => {
        await supertest(app).get('/refreshToken').expect(401);

        expect(User.findOne).not.toHaveBeenCalled();
    });

    it('devrait renvoyer 403 si aucun utilisateur ne possède ce refresh token', async () => {
        const token = signRefreshToken({ userId: USER_ID, userRole: 'Utilisateur' });
        User.findOne.mockResolvedValue(null);

        await supertest(app)
            .get('/refreshToken')
            .set('Cookie', `jwt=${token}`)
            .expect(403);

        expect(User.findOne).toHaveBeenCalledWith({ refreshToken: token });
    });

    it('devrait renvoyer un nouvel access token pour un refresh token valide', async () => {
        const token = signRefreshToken({ userId: USER_ID, userRole: 'Utilisateur' });
        User.findOne.mockResolvedValue({ _id: USER_ID, refreshToken: token });

        const response = await supertest(app)
            .get('/refreshToken')
            .set('Cookie', `jwt=${token}`)
            .expect(200);

        expect(response.body).toMatchObject({ userId: USER_ID, userRole: 'Utilisateur' });
        const decoded = jwt.verify(response.body.accessToken, process.env.AUTH_TOKKEN_CODE);
        expect(decoded).toMatchObject({ userId: USER_ID, userRole: 'Utilisateur' });
    });

    it('devrait renvoyer 403 et effacer le cookie si le token appartient à un autre utilisateur', async () => {
        const token = signRefreshToken({ userId: USER_ID, userRole: 'Utilisateur' });
        User.findOne.mockResolvedValue({ _id: '64ef440f0ce1d05598047939', refreshToken: token });

        const response = await supertest(app)
            .get('/refreshToken')
            .set('Cookie', `jwt=${token}`)
            .expect(403);

        expect(response.headers['set-cookie'][0]).toMatch(/^jwt=;/);
    });

    it('devrait renvoyer 403 si le refresh token a expiré', async () => {
        const token = signRefreshToken(
            { userId: USER_ID, userRole: 'Utilisateur', exp: Math.floor(Date.now() / 1000) - 60 },
            {}
        );
        User.findOne.mockResolvedValue({ _id: USER_ID, refreshToken: token });

        await supertest(app)
            .get('/refreshToken')
            .set('Cookie', `jwt=${token}`)
            .expect(403);
    });
});
