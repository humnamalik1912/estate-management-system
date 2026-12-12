
pipeline {
    agent any

    environment {
        DOCKER = 'C:\\Users\\Amjad\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe'
    }

    stages {

        stage('Git Checkout') {
            steps {
                echo 'Code downloaded from GitHub'
            }
        }

        stage('Check Tools') {
            steps {
                bat 'node --version'
                bat 'npm --version'
                bat '"%DOCKER%" --version'
                bat 'kubectl version --client'
            }
        }

        stage('Build Backend Image') {
            steps {
                dir('backend') {
                    bat '"%DOCKER%" build -t estate-management-system-backend:latest .'
                }
            }
        }

        stage('Build Frontend Image') {
            steps {
                dir('frontend') {
                    bat '"%DOCKER%" build -t estate-management-system-frontend:latest .'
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
