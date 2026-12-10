pipeline {
  agent any

  stages {
    stage('Build backend') {
      steps {
        dir('backend') {
          sh 'docker build -t estate-backend:latest .'
        }
      }
    }
    stage('Build frontend') {
      steps {
        dir('frontend') {
          sh 'docker build -t estate-frontend:latest .'
        }
      }
    }
  }
}
