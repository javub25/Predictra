const LOGIN_ERROR = 'Invalid email or password';

export const AUTH_CONSTANTS = {
    USER_NAME: 'Javier',
    USER_EMAIL: 'javi@example.com',
    USER_PASSWORD: 'fake-password',

    LOGIN_BUTTON: /log in/i,
    REGISTER_BUTTON: /create account/i,
    LOGOUT_BUTTON: /log out/i,

    NO_ERROR: null,
    LOGIN_ERROR,
    REGISTER_ERROR: 'User already exists',
    LOGOUT_ERROR: 'Something went wrong',
    CONNECTION_ERROR: new TypeError('Failed to fetch'),

    ERROR_MESSAGES: {
        unknown: 'Something went wrong. Please try again.',
        noConnection: 'Could not connect. Please check your connection and try again.',
    },

    SUCCESS_RESPONSE: { data: null, error: null },

    UNAUTHORIZED_RESPONSE: {
        data: null,
        error: { message: LOGIN_ERROR, status: 401, statusText: 'Unauthorized' },
    },

    NO_REASON_RESPONSE: {
        data: null,
        error: { status: 500, statusText: 'Internal Server Error' },
    },
};
