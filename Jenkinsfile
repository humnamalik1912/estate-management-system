
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 45, unit: 'MINUTES')
    }

    parameters {
        string(name: 'IMAGE_REGISTRY', defaultValue: '', description: 'Optional registry, for example ghcr.io/your-user')
        string(name: 'IMAGE_TAG', defaultValue: '', description: 'Optional image tag (defaults to the Jenkins build number)')
        booleanParam(name: 'PUSH_IMAGES', defaultValue: false, description: 'Push backend and frontend images')
        string(name: 'REGISTRY_CREDENTIALS_ID', defaultValue: '', description: 'Jenkins Username with password credential ID')
        booleanParam(name: 'DEPLOY_TO_KUBERNETES', defaultValue: false, description: 'Deploy to Kubernetes')
        string(name: 'KUBECONFIG_CREDENTIALS_ID', defaultValue: '', description: 'Jenkins Secret file credential ID containing kubeconfig')
    }

    environment {
        BUILD_IMAGE_TAG = "${params.IMAGE_TAG ?: env.BUILD_NUMBER}"
        DOCKER = 'C:\\Users\\Amjad\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe'
        KUBECTL = 'C:\\Users\\Amjad\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\kubectl.exe'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout([
                    $class: 'GitSCM',
                    branches: scm.branches,
                    extensions: scm.extensions + [[$class: 'CleanCheckout']],
                    userRemoteConfigs: scm.userRemoteConfigs
                ])
            }
        }

        stage('Check Tools') {
            steps {
                script {
                    if (isUnix()) {
                        sh 'node --version && npm --version && docker --version && kubectl version --client'
                    } else {
                        bat 'node --version && npm --version && "%DOCKER%" --version && "%KUBECTL%" version --client'
                    }
                }
            }
        }

        stage('Install and Test') {
            parallel {
                stage('Backend') {
                    steps {
                        dir('backend') {
                            script {
                                if (isUnix()) {
                                    sh 'npm ci && npm test'
                                } else {
                                    bat 'npm ci && npm test'
                                }
                            }
                        }
                    }
                }
                stage('Frontend') {
                    steps {
                        dir('frontend') {
                            script {
                                if (isUnix()) {
                                    sh 'npm ci && npm test && npm run build'
                                } else {
                                    bat 'npm ci && npm test && npm run build'
                                }
                            }
                        }
                    }
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                script {
                    def registry = params.IMAGE_REGISTRY?.trim()
                    def backendImage = registry ? "${registry}/estate-backend:${BUILD_IMAGE_TAG}" : "estate-backend:${BUILD_IMAGE_TAG}"
                    def frontendImage = registry ? "${registry}/estate-frontend:${BUILD_IMAGE_TAG}" : "estate-frontend:${BUILD_IMAGE_TAG}"

                    env.BACKEND_IMAGE = backendImage
                    env.FRONTEND_IMAGE = frontendImage
                    env.IMAGE_REGISTRY = params.IMAGE_REGISTRY?.trim() ?: ''
                    env.REGISTRY_HOST = registry ? registry.tokenize('/')[0] : ''

                    if (isUnix()) {
                        sh "docker build -t '${backendImage}' -t '${registry ? registry + '/estate-backend:latest' : 'estate-backend:latest'}' ./backend"
                        sh "docker build -t '${frontendImage}' -t '${registry ? registry + '/estate-frontend:latest' : 'estate-frontend:latest'}' ./frontend"
                    } else {
                        bat "\"%DOCKER%\" build -t \"${backendImage}\" -t \"${registry ? registry + '/estate-backend:latest' : 'estate-backend:latest'}\" .\\backend"
                        bat "\"%DOCKER%\" build -t \"${frontendImage}\" -t \"${registry ? registry + '/estate-frontend:latest' : 'estate-frontend:latest'}\" .\\frontend"
                    }
                }
            }
        }

        stage('Push Docker Images') {
            when {
                expression { return params.PUSH_IMAGES }
            }
            steps {
                script {
                    if (!params.IMAGE_REGISTRY?.trim()) {
                        error('IMAGE_REGISTRY is required when PUSH_IMAGES is enabled.')
                    }
                    if (!params.REGISTRY_CREDENTIALS_ID?.trim()) {
                        error('REGISTRY_CREDENTIALS_ID is required when PUSH_IMAGES is enabled.')
                    }
                }
                withCredentials([usernamePassword(
                    credentialsId: params.REGISTRY_CREDENTIALS_ID,
                    usernameVariable: 'REGISTRY_USERNAME',
                    passwordVariable: 'REGISTRY_PASSWORD'
                )]) {
                    script {
                        def registryHost = params.IMAGE_REGISTRY.tokenize('/')[0]
                        if (isUnix()) {
                            sh 'printf "%s" "$REGISTRY_PASSWORD" | docker login "$REGISTRY_HOST" -u "$REGISTRY_USERNAME" --password-stdin'
                            sh 'docker push "$BACKEND_IMAGE" && docker push "$FRONTEND_IMAGE"'
                            sh 'docker push "${IMAGE_REGISTRY}/estate-backend:latest" && docker push "${IMAGE_REGISTRY}/estate-frontend:latest"'
                        } else {
                            withEnv(["REGISTRY_HOST=${registryHost}"]) {
                                bat '"%DOCKER%" login "%REGISTRY_HOST%" -u "%REGISTRY_USERNAME%" -p "%REGISTRY_PASSWORD%"'
                                bat '"%DOCKER%" push "%BACKEND_IMAGE%" && "%DOCKER%" push "%FRONTEND_IMAGE%"'
                                bat '"%DOCKER%" push "%IMAGE_REGISTRY%/estate-backend:latest" && "%DOCKER%" push "%IMAGE_REGISTRY%/estate-frontend:latest"'
                            }
                        }
                    }
                }
            }
        }

        stage('Deploy to Kubernetes') {
            when {
                expression { return params.DEPLOY_TO_KUBERNETES }
            }
            steps {
                script {
                    if (!params.KUBECONFIG_CREDENTIALS_ID?.trim()) {
                        error('KUBECONFIG_CREDENTIALS_ID is required when DEPLOY_TO_KUBERNETES is enabled.')
                    }
                }
                withCredentials([file(
                    credentialsId: params.KUBECONFIG_CREDENTIALS_ID,
                    variable: 'KUBECONFIG'
                )]) {
                    script {
                        if (isUnix()) {
                            sh 'kubectl apply -f k8s/mongo.yaml'
                            sh 'kubectl apply -f k8s/backend-deployment.yaml'
                            sh 'kubectl apply -f k8s/frontend-deployment.yaml'
                            sh 'kubectl apply -f k8s/services.yaml'
                            sh 'kubectl set image deployment/estate-backend backend="$BACKEND_IMAGE"'
                            sh 'kubectl set image deployment/estate-frontend frontend="$FRONTEND_IMAGE"'
                            sh 'kubectl rollout status deployment/estate-backend --timeout=180s'
                            sh 'kubectl rollout status deployment/estate-frontend --timeout=180s'
                        } else {
                            bat '"%KUBECTL%" apply -f k8s\\mongo.yaml'
                            bat '"%KUBECTL%" apply -f k8s\\backend-deployment.yaml'
                            bat '"%KUBECTL%" apply -f k8s\\frontend-deployment.yaml'
                            bat '"%KUBECTL%" apply -f k8s\\services.yaml'
                            bat '"%KUBECTL%" set image deployment/estate-backend backend="%BACKEND_IMAGE%"'
                            bat '"%KUBECTL%" set image deployment/estate-frontend frontend="%FRONTEND_IMAGE%"'
                            bat '"%KUBECTL%" rollout status deployment/estate-backend --timeout=180s'
                            bat '"%KUBECTL%" rollout status deployment/estate-frontend --timeout=180s'
                        }
                    }
                }
            }
        }
    }

    post {
        success {
            echo 'Estate Management Jenkins pipeline completed successfully.'
        }
        failure {
            echo 'Estate Management Jenkins pipeline failed. Check the console output.'
        }
        always {
            script {
                if (isUnix()) {
                    sh 'docker images estate-backend 2>/dev/null || true; docker images estate-frontend 2>/dev/null || true'
                } else {
                    bat '"%DOCKER%" images estate-backend || exit /b 0 & "%DOCKER%" images estate-frontend || exit /b 0'
                }
            }
        }
    }
}
