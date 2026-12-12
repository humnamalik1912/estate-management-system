
pipeline {
    agent any

    environment {
        DOCKER = 'C:\\Users\\Amjad\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe'

        KUBECTL = 'C:\\Users\\Amjad\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\kubectl.exe'
    }

    stages {

        stage('Git Checkout') {
            steps {
                echo 'Code downloaded from GitHub'
            }
        }

        stage('Check Tools') {
            steps {
                echo 'Checking installed tools...'

                bat 'node --version'
                bat 'npm --version'
                bat '"%DOCKER%" --version'
                bat '"%KUBECTL%" version --client'
            }
        }

        stage('Build Backend Image') {
            steps {
                echo 'Building Backend Docker Image...'

                dir('backend') {
                    bat '"%DOCKER%" build -t estate-management-system-backend:latest .'
                }
            }
        }

        stage('Build Frontend Image') {
            steps {
                echo 'Building Frontend Docker Image...'

                dir('frontend') {
                    bat '"%DOCKER%" build -t estate-management-system-frontend:latest .'
                }
            }
        }

        stage('Verify Docker Images') {
            steps {
                bat '"%DOCKER%" images'
            }
        }
    }

    post {
        success {
            echo 'Estate Management CI/CD Pipeline Successful!'
        }

        failure {
            echo 'Pipeline Failed! Check Console Output.'
        }

        always {
            echo 'Jenkins Pipeline Execution Completed.'
        }
    }
}
