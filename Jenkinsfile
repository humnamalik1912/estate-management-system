
pipeline {
    agent any

    stages {

        stage('Git Checkout') {
            steps {
                echo 'Source code downloaded from GitHub'
            }
        }

        stage('Check Tools') {
            steps {
                bat 'node --version'
                bat 'npm --version'
                bat 'docker --version'
                bat 'kubectl version --client'
            }
        }

        stage('Build Backend Image') {
            steps {
                dir('backend') {
                    bat 'docker build -t estate-management-system-backend:latest .'
                }
            }
        }

        stage('Build Frontend Image') {
            steps {
                dir('frontend') {
                    bat 'docker build -t estate-management-system-frontend:latest .'
                }
            }
        }

    }

    post {
        success {
            echo 'Estate Management Pipeline Successful!'
        }

        failure {
            echo 'Pipeline Failed! Check Console Output.'
        }
    }
}
